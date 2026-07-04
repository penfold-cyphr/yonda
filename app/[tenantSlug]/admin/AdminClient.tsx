'use client';

import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LocationsTab } from './LocationsTab';
import { ReviewsTab } from './ReviewsTab';
import { SettingsTab } from './SettingsTab';
import type { Tenant, LocationWithImages, Review } from '@/types/database';

type Props = {
  tenant: Tenant;
  locations: (LocationWithImages & { location_images: { id: string; url: string; alt: string; sort_order: number }[] })[];
  reviews: (Review & { location: { name: string } | null })[];
  role: 'owner' | 'editor';
};

export function AdminClient({ tenant, locations, reviews, role }: Props) {
  return (
    <div className="min-h-dvh bg-stone-50">
      <div className="bg-white border-b border-stone-200 px-5 pt-12 pb-4 max-w-3xl mx-auto">
        <p className="text-xs text-amber-700 font-semibold uppercase tracking-widest mb-1">CMS</p>
        <h1 className="font-serif text-2xl font-semibold text-stone-900">{tenant.name}</h1>
        <p className="text-xs text-stone-400 mt-0.5 capitalize">{role}</p>
      </div>

      <div className="max-w-3xl mx-auto px-5 py-5">
        <Tabs defaultValue="locations">
          <TabsList className="mb-6">
            <TabsTrigger value="locations">Locations</TabsTrigger>
            <TabsTrigger value="reviews">Reviews</TabsTrigger>
            {role === 'owner' && <TabsTrigger value="settings">Settings</TabsTrigger>}
          </TabsList>

          <TabsContent value="locations">
            <LocationsTab tenant={tenant} locations={locations} />
          </TabsContent>

          <TabsContent value="reviews">
            <ReviewsTab reviews={reviews} locations={locations} />
          </TabsContent>

          {role === 'owner' && (
            <TabsContent value="settings">
              <SettingsTab tenant={tenant} />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  );
}
