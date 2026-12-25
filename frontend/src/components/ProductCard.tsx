import React from 'react';
import { Link, useNavigate } from '../router/Router';
import { MapPin, ShieldCheck, Star, Leaf, Package, Heart } from 'lucide-react';
import { Product } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

export const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const { t, tCategory } = useLanguage();
  const { user, wishlistIds, toggleWishlist } = useAuth();
  const navigate = useNavigate();
  const isWished = wishlistIds.includes(product.id);
  const imageUrl =
    product.images?.[0]?.url || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=600&q=80';

  const handleHeartClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return navigate('/login');
    if (user.role !== 'BUYER') return;
    await toggleWishlist(product.id);
  };

  return (
    <Link
      to={`/products/${product.id}`}
      className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        <img
          src={imageUrl}
          alt={product.name}
          onError={(e) => {
            e.currentTarget.src = '/images/hero-farm.jpg';
          }}
          className="h-full w-full object-cover object-center transition duration-300 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-semibold text-forest-700 shadow-sm">
            {tCategory(product.category?.name) || 'Produce'}
          </span>
          {product.isOrganic && (
            <span className="inline-flex items-center gap-1 rounded-full bg-forest-600 px-2.5 py-0.5 text-xs font-semibold text-white shadow-sm">
              <Leaf className="h-3 w-3" /> {t('organic')}
            </span>
          )}
        </div>
        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          <span className="rounded-full bg-harvest-500 px-2.5 py-0.5 text-xs font-bold text-slate-950 shadow-sm">
            {t('grade')} {product.qualityGrade.replace('_PLUS', '+')}
          </span>
          {(!user || user.role === 'BUYER') && (
            <button
              type="button"
              onClick={handleHeartClick}
              aria-label={isWished ? 'Remove from wishlist' : 'Add to wishlist'}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/95 shadow-sm transition hover:scale-110"
            >
              <Heart
                className={`h-4 w-4 transition ${
                  isWished ? 'fill-red-500 text-red-500' : 'text-slate-600 hover:text-red-500'
                }`}
              />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 font-display text-base font-bold text-slate-900 group-hover:text-forest-600">
          {product.name}
        </h3>

        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
          <MapPin className="h-3.5 w-3.5 text-forest-500" />
          <span>{product.location}</span>
        </div>

        {product.farmer && (
          <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
            <span className="inline-flex items-center gap-1 font-medium">
              {product.farmer.farmName}
              {product.farmer.verificationStatus === 'VERIFIED' && (
                <span title={t('verifiedBadge')}>
                  <ShieldCheck className="h-3.5 w-3.5 text-forest-600" />
                </span>
              )}
            </span>
            <span className="inline-flex items-center gap-0.5 font-semibold text-harvest-600">
              <Star className="h-3.5 w-3.5 fill-harvest-400 text-harvest-500" />
              {product.farmer.ratingAvg?.toFixed(1) || '4.8'}
            </span>
          </div>
        )}

        <div className="mt-auto flex items-end justify-between border-t border-slate-100 pt-3">
          <div>
            <p className="text-lg font-extrabold text-forest-700">
              ₹{product.pricePerUnit}
              <span className="text-xs font-medium text-slate-500">/{product.unit.toLowerCase()}</span>
            </p>
            <p className="text-[11px] text-slate-500">
              {t('moq')}: {product.minOrderQty} {product.unit.toLowerCase()}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-lg bg-forest-50 px-2.5 py-1 text-xs font-semibold text-forest-700">
            <Package className="h-3.5 w-3.5" />
            {product.availableQty} {product.unit.toLowerCase()}
          </span>
        </div>
      </div>
    </Link>
  );
};
