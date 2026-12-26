import React, { useEffect, useState } from 'react';
import { Truck, CheckCircle2, AlertTriangle, MapPin, Navigation, Phone, UserCheck } from 'lucide-react';
import { DashboardLayout, SidebarItem } from '../../components/DashboardLayout';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export const DeliveryDashboard: React.FC = () => {
  const { user } = useAuth();
  const { t, tStatus } = useLanguage();
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [readyOrders, setReadyOrders] = useState<any[]>([]);
  const [partners, setPartners] = useState<any[]>([]);
  const [selectedPartner, setSelectedPartner] = useState<Record<string, string>>({});
  const [locationInputs, setLocationInputs] = useState<Record<string, string>>({});
  const [toast, setToast] = useState('');

  const sidebarItems: SidebarItem[] = [
    { label: t('deliveryOps'), to: '/delivery', icon: Truck },
  ];

  const loadData = async () => {
    const { data } = await api.get('/deliveries');
    setDeliveries(data.deliveries || []);
    setReadyOrders(data.readyOrders || []);
    setPartners(data.partners || []);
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
      const chosenId = selectedPartner[orderId] || partners[0]?.id;
      const partner = partners.find((p) => p.id === chosenId);
      await api.post(`/deliveries/assign/${orderId}`, {
        deliveryProfileId: partner?.id,
        partnerName: partner?.fullName || user?.fullName || 'Vikram Goud',
        partnerPhone: partner?.phone || user?.phone || '+91 98490 77889',
        vehicleNumber: partner?.vehicleNumber || 'TS 07 UB 4521',
      });
      notifyToast(`Delivery allocated to ${partner?.fullName || 'Vikram Goud'}!`);
      loadData();
    } catch (err: any) {
      notifyToast(err.response?.data?.error || 'Could not assign delivery.');
    }
  };

  const updateDelivery = async (id: string, payload: Record<string, unknown>) => {
    try {
      await api.patch(`/deliveries/${id}`, payload);
      notifyToast(
        payload.status === 'DELIVERED'
          ? 'Marked Delivered! Order statement sent to Farmer & Buyer.'
          : 'Delivery & live location updated!'
      );
      loadData();
    } catch (err: any) {
      notifyToast(err.response?.data?.error || 'Could not update delivery status.');
    }
  };

  const shareGpsLocation = (deliveryId: string) => {
    if (!navigator.geolocation) {
      notifyToast('GPS is not supported on this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coords = `GPS ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`;
        setLocationInputs((prev) => ({ ...prev, [deliveryId]: coords }));
        await updateDelivery(deliveryId, { currentLocation: coords });
      },
      () => notifyToast('Location permission denied. Type location manually instead.')
    );
  };

  return (
    <DashboardLayout
      title={t('deliveryDashTitle')}
      subtitle={user?.deliveryProfile?.vehicleType || user?.fullName}
      items={sidebarItems}
      showBackButton={false}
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

        {/* Orders Ready for Partner Allocation */}
        {readyOrders.length > 0 && (
          <div className="card p-6">
            <h2 className="font-display text-lg font-bold text-slate-900">{t('confirmedAwaitingPickup')}</h2>
            <div className="mt-4 space-y-3">
              {readyOrders.map((o) => (
                <div key={o.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-cream-50/50 p-4">
                  <div>
                    <p className="font-display font-bold text-slate-900">{o.orderNumber}</p>
                    <p className="text-xs text-slate-500">
                      {o.farmer?.farmName} ({o.farmer?.district || 'Telangana'}) → {o.buyer?.businessName} ({o.deliveryDistrict})
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={selectedPartner[o.id] || partners[0]?.id || ''}
                      onChange={(e) => setSelectedPartner({ ...selectedPartner, [o.id]: e.target.value })}
                      className="input w-64 py-1.5 text-xs"
                    >
                      {partners.length > 0 ? (
                        partners.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.fullName} — {p.vehicleNumber}
                          </option>
                        ))
                      ) : (
                        <option value="del-1">Vikram Goud — TS 07 UB 4521</option>
                      )}
                    </select>
                    <button onClick={() => assignOrder(o.id)} className="btn-primary py-2 text-xs">
                      {t('assignSchedulePickup')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Assigned Deliveries with Live Partner Info & Location Tracking */}
        <div className="space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900">{t('assignedDeliveries')}</h2>
          {deliveries.length === 0 ? (
            <div className="card p-8 text-center text-sm text-slate-500">
              No deliveries assigned yet. Orders marked Ready for Pickup will appear above for partner allocation.
            </div>
          ) : deliveries.map((d) => (
            <div key={d.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-base font-bold text-slate-900">
                    {d.order?.orderNumber}
                  </p>
                  {(d.order?.farmer?.farmName || d.order?.buyer?.businessName) && (
                    <p className="mt-0.5 text-xs font-medium text-slate-600">
                      {d.order?.farmer?.farmName || 'Farmer'} → {d.order?.buyer?.businessName || 'Buyer'}
                    </p>
                  )}
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-forest-50 px-2.5 py-1 font-semibold text-forest-800">
                      <UserCheck className="h-3.5 w-3.5" />
                      Allocated: {d.partnerName || 'Unassigned'} {d.vehicleNumber ? `(${d.vehicleNumber})` : ''}
                    </span>
                    {d.partnerPhone && (
                      <span className="inline-flex items-center gap-1 text-slate-600">
                        <Phone className="h-3.5 w-3.5 text-forest-600" /> {d.partnerPhone}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
                    <MapPin className="h-3.5 w-3.5 text-forest-600" />
                    <strong>Pickup:</strong> {d.pickupAddress}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
                    <MapPin className="h-3.5 w-3.5 text-harvest-600" />
                    <strong>Drop:</strong> {d.deliveryAddress}
                  </p>
                  {d.currentLocation && (
                    <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-harvest-50 px-2.5 py-1 text-xs font-semibold text-harvest-800">
                      <Navigation className="h-3.5 w-3.5" />
                      Live Location: {d.currentLocation}
                    </p>
                  )}
                </div>
                <span className="rounded-full bg-forest-100 px-3 py-1 text-xs font-bold text-forest-700">
                  {tStatus(d.status)}
                </span>
              </div>

              {d.status !== 'DELIVERED' && (
                <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-cream-50 p-3">
                  <input
                    type="text"
                    placeholder="Enter live location (e.g. Gachibowli Junction, Hyderabad)"
                    value={locationInputs[d.id] || ''}
                    onChange={(e) => setLocationInputs({ ...locationInputs, [d.id]: e.target.value })}
                    className="input min-w-[220px] flex-1 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => shareGpsLocation(d.id)}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    <Navigation className="h-3.5 w-3.5" /> Use GPS
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const loc = locationInputs[d.id]?.trim();
                      if (!loc) return notifyToast('Please enter a live location or tap Use GPS.');
                      updateDelivery(d.id, { currentLocation: loc });
                    }}
                    className="btn-primary py-1.5 px-3 text-xs"
                  >
                    Update Location
                  </button>
                </div>
              )}

              {d.issueReport && (
                <div className="mt-3 rounded-xl bg-red-50 p-2.5 text-xs font-medium text-red-700">
                  {d.issueReport}
                </div>
              )}

              {Array.isArray(d.trackingNotes) && d.trackingNotes.length > 0 && (
                <div className="mt-3 space-y-1 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                  <p className="font-semibold text-slate-700">Tracking History</p>
                  {d.trackingNotes.map((tn: any, idx: number) => (
                    <div key={idx} className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <strong>{tStatus(tn.status)}:</strong> {tn.note}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {tn.timestamp ? new Date(tn.timestamp).toLocaleString('en-IN') : ''}
                      </span>
                    </div>
                  ))}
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
                        currentLocation: `Delivered at ${d.deliveryAddress}`,
                        proofOfDeliveryUrl: 'https://kisankart.in/pod/signed-receipt.jpg',
                      })
                    }
                    className="btn-primary py-1.5 text-xs"
                    title="Marks parcel delivered and notifies both Farmer and Buyer"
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
