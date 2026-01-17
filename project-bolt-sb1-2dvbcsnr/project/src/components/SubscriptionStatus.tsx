import React from 'react';
import { Crown, Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSubscription } from '../hooks/useSubscription';

export function SubscriptionStatus() {
  const { subscription, loading, isActive, isPastorPlan, planName } = useSubscription();

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-4">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/3 mb-2"></div>
          <div className="h-3 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          {isPastorPlan ? (
            <Crown className="h-5 w-5 text-yellow-500 mr-2" />
          ) : (
            <div className="h-5 w-5 bg-gray-300 rounded-full mr-2" />
          )}
          <h3 className="text-lg font-semibold text-gray-900">{planName}</h3>
        </div>
        
        {!isPastorPlan && (
          <Link
            to="/pricing"
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
          >
            Actualizar Plan
          </Link>
        )}
      </div>

      {isActive && subscription?.current_period_end && (
        <div className="flex items-center text-sm text-gray-600 mb-2">
          <Calendar className="h-4 w-4 mr-2" />
          <span>
            Renovación: {formatDate(subscription.current_period_end)}
          </span>
        </div>
      )}

      {subscription?.cancel_at_period_end && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mt-3">
          <p className="text-sm text-yellow-800">
            Tu suscripción se cancelará al final del período actual.
          </p>
        </div>
      )}

      {!isActive && (
        <div className="text-sm text-gray-600">
          <p className="mb-2">Plan gratuito con acceso limitado:</p>
          <ul className="list-disc list-inside space-y-1 text-xs">
            <li>3 predicaciones por mes</li>
            <li>3 contenidos para redes por mes</li>
            <li>1 prueba gratuita de cada herramienta</li>
          </ul>
        </div>
      )}
    </div>
  );
}