import React, { useEffect, useState } from 'react';
import { Truck, CheckCircle2, AlertTriangle, MapPin } from 'lucide-react';
import { DashboardLayout, SidebarItem } from '../../components/DashboardLayout';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export const DeliveryDashboard: React.FC = () => {
  const { user } = useAuth();
  const { t, tStatus } = useLanguage();
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [readyOrders, setReadyOrders] = useState<any[]>([]);
  const [toast, setToast] = useState('');

  const sidebarItems: SidebarItem[] = [
    { label: t('deliveryOps'), to: '/delivery', icon: Truck },
  ];

  const loadData = async () => {
    const { data } = await api.get('/deliveries');
    setDeliveries(data.deliveries || []);
    setReadyOrders(data.readyOrders || []);
  };

  useEffect(() => {
    loadData().catch(() => {});
  }, []);

  const notifyToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const assignOrder = async (orderId: string) => {
    try {
      await api.post(`/deliveries/assign/${orderId}`, {
        partnerName: user?.fullName || 'Vikram Goud',
        partnerPhone: user?.phone || '+91 98490 77889',
      });
      notifyToast('Delivery assigned to your fleet!');
      loadData();
    } catch (err: any) {
      notifyToast(err.response?.data?.error || 'Could not assign delivery.');
    }
  };

  const updateDelivery = async (id: string, payload: Record<string, unknown>) => {
    try {
      await api.patch(`/deliveries/${id}`, payload);
      notifyToast('Delivery status updated!');
      loadData();
    } catch (err: any) {
      notifyToast(err.response?.data?.error || 'Could not update delivery status.');
    }
  };

  return (
    <DashboardLayout
      title={t('deliveryDashTitle')}
      subtitle={user?.deliveryProfile?.vehicleType || user?.fullName}
      items={sidebarItems}
    >
      {toast && (
        <div className="mb-4 rounded-xl border border-forest-200 bg-forest-50 px-4 py-3 text-sm font-semibold text-forest-800">
          {toast}
        </div>
      )}

      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="card p-5">
            <p className="text-xs text-slate-500">{t('awaitingAssignment')}</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-harvest-600">{readyOrders.length}</p>
          </div>
          <div className="card p-5">
            <p className="text-xs text-slate-500">{t('activeDeliveries')}</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-forest-700">
              {deliveries.filter((d) => d.status !== 'DELIVERED').length}
            </p>
          </div>
          <div className="card p-5">
            <p className="text-xs text-slate-500">{t('completedDeliveries')}</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-slate-900">
              {deliveries.filter((d) => d.status === 'DELIVERED').length}
            </p>
          </div>
        </div>

        {readyOrders.length > 0 && (
          <div className="card p-6">
            <h2 className="font-display text-lg font-bold text-slate-900">{t('confirmedAwaitingPickup')}</h2>
            <div className="mt-4 space-y-3">
              {readyOrders.map((o) => (
                <div key={o.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-4">
                  <div>
                    <p className="font-display font-bold text-slate-900">{o.orderNumber}</p>
                    <p className="text-xs text-slate-500">
                      {o.farmer?.farmName} ({o.farmer?.district}) → {o.buyer?.businessName} ({o.deliveryDistrict})
                    </p>
                  </div>
                  <button onClick={() => assignOrder(o.id)} className="btn-primary py-1.5 text-xs">
                    {t('assignSchedulePickup')}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900">{t('assignedDeliveries')}</h2>
          {deliveries.map((d) => (
            <div key={d.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-base font-bold text-slate-900">
                    {d.order?.orderNumber} — {d.partnerName}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                    <MapPin className="h-3.5 w-3.5 text-forest-600" />
                    {d.pickupAddress}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
                    <MapPin className="h-3.5 w-3.5 text-harvest-600" />
                    {d.deliveryAddress}
                  </p>
                </div>
                <span className="rounded-full bg-forest-100 px-3 py-1 text-xs font-bold text-forest-700">
                  {tStatus(d.status)}
                </span>
              </div>

              {d.issueReport && (
                <div className="mt-3 rounded-xl bg-red-50 p-2.5 text-xs font-medium text-red-700">
                  {d.issueReport}
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {d.status === 'ASSIGNED' && (
                  <button onClick={() => updateDelivery(d.id, { status: 'PICKED_UP' })} className="btn-primary py-1.5 text-xs">
                    {t('markPickedUp')}
                  </button>
                )}
                {d.status === 'PICKED_UP' && (
                  <button onClick={() => updateDelivery(d.id, { status: 'OUT_FOR_DELIVERY' })} className="btn-harvest py-1.5 text-xs">
                    {t('outForDelivery')}
                  </button>
                )}
                {['OUT_FOR_DELIVERY', 'IN_TRANSIT', 'PICKED_UP'].includes(d.status) && (
                  <button
                    onClick={() =>
                      updateDelivery(d.id, {
                        status: 'DELIVERED',
                        proofOfDeliveryUrl: 'https://kisankart.in/pod/signed-receipt.jpg',
                      })
                    }
                    className="btn-primary py-1.5 text-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> {t('confirmDeliveredPod')}
                  </button>
                )}
                {d.status !== 'DELIVERED' && (
                  <button
                    onClick={() =>
                      updateDelivery(d.id, {
                        status: 'DELAYED',
                        issueReport: 'Traffic / Weather delay reported by driver',
                      })
                    }
                    className="btn-secondary py-1.5 text-xs text-amber-700"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" /> {t('reportDelayDamage')}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
};
