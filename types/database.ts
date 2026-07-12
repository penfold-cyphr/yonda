export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export type Database = {
  public: {
    Tables: {
      tenants: {
        Row: {
          id: string;
          slug: string;
          name: string;
          description: string | null;
          hero_image: string | null;
          default_lat: number;
          default_lng: number;
          default_zoom: number;
          map_style: string | null;
          brand_color: string | null;
          is_published: boolean;
          guide_type: 'location' | 'route' | 'geo' | null;
          author_name: string | null;
          author_bio: string | null;
          author_avatar: string | null;
          price_cents: number;
          currency: string;
          // Impact layer (migration-impact.sql) — optional until migrated
          destination?: string | null;
          causes?: string[];
          quick_facts?: Record<string, string> | null;
          author_video?: string | null;
          community_project_id?: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          description?: string | null;
          hero_image?: string | null;
          default_lat?: number;
          default_lng?: number;
          default_zoom?: number;
          map_style?: string | null;
          brand_color?: string | null;
          is_published?: boolean;
          guide_type?: 'location' | 'route' | 'geo' | null;
          author_name?: string | null;
          author_bio?: string | null;
          author_avatar?: string | null;
          price_cents?: number;
          currency?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name?: string;
          description?: string | null;
          hero_image?: string | null;
          default_lat?: number;
          default_lng?: number;
          default_zoom?: number;
          map_style?: string | null;
          brand_color?: string | null;
          is_published?: boolean;
          guide_type?: 'location' | 'route' | 'geo' | null;
          author_name?: string | null;
          author_bio?: string | null;
          author_avatar?: string | null;
          price_cents?: number;
          currency?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      tenant_members: {
        Row: {
          tenant_id: string;
          user_id: string;
          role: 'owner' | 'editor';
        };
        Insert: {
          tenant_id: string;
          user_id: string;
          role: 'owner' | 'editor';
        };
        Update: {
          tenant_id?: string;
          user_id?: string;
          role?: 'owner' | 'editor';
        };
        Relationships: [];
      };
      locations: {
        Row: {
          id: string;
          tenant_id: string;
          name: string;
          type: string;
          description: string | null;
          short_description: string | null;
          lat: number;
          lng: number;
          address: string | null;
          neighbourhood: string | null;
          tags: string[];
          price_level: number | null;
          opening_hours: Json | null;
          website: string | null;
          phone: string | null;
          audio_url: string | null;
          featured: boolean;
          is_published: boolean;
          // Route Guide UX (migration-guide-types.sql / migration-route-guides.sql)
          sequence: number | null;
          unlock_method: 'visible' | 'scan' | 'proximity';
          show_hours: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          name: string;
          type: string;
          description?: string | null;
          short_description?: string | null;
          lat: number;
          lng: number;
          address?: string | null;
          neighbourhood?: string | null;
          tags?: string[];
          price_level?: number | null;
          opening_hours?: Json | null;
          website?: string | null;
          phone?: string | null;
          audio_url?: string | null;
          featured?: boolean;
          is_published?: boolean;
          sequence?: number | null;
          unlock_method?: 'visible' | 'scan' | 'proximity';
          show_hours?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          name?: string;
          type?: string;
          description?: string | null;
          short_description?: string | null;
          lat?: number;
          lng?: number;
          address?: string | null;
          neighbourhood?: string | null;
          tags?: string[];
          price_level?: number | null;
          opening_hours?: Json | null;
          website?: string | null;
          phone?: string | null;
          audio_url?: string | null;
          featured?: boolean;
          is_published?: boolean;
          sequence?: number | null;
          unlock_method?: 'visible' | 'scan' | 'proximity';
          show_hours?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      location_images: {
        Row: {
          id: string;
          location_id: string;
          url: string;
          alt: string;
          sort_order: number;
        };
        Insert: {
          id?: string;
          location_id: string;
          url: string;
          alt?: string;
          sort_order?: number;
        };
        Update: {
          id?: string;
          location_id?: string;
          url?: string;
          alt?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      reviews: {
        Row: {
          id: string;
          location_id: string;
          author: string;
          rating: number;
          body: string;
          source: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          location_id: string;
          author: string;
          rating: number;
          body: string;
          source?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          location_id?: string;
          author?: string;
          rating?: number;
          body?: string;
          source?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      favourites: {
        Row: {
          user_id: string;
          location_id: string;
          tenant_id: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          location_id: string;
          tenant_id: string;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          location_id?: string;
          tenant_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          role: 'admin' | 'user' | 'local';
          email: string | null;
          full_name: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          role?: 'admin' | 'user' | 'local';
          email?: string | null;
          full_name?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          role?: 'admin' | 'user' | 'local';
          email?: string | null;
          full_name?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      itineraries: {
        Row: {
          id: string;
          tenant_id: string;
          user_id: string | null;
          session_id: string | null;
          prompt: string;
          date: string | null;
          stops: Json;
          travel_mode: string;
          summary: string;
          share_slug: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          tenant_id: string;
          user_id?: string | null;
          session_id?: string | null;
          prompt: string;
          date?: string | null;
          stops?: Json;
          travel_mode?: string;
          summary?: string;
          share_slug?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          tenant_id?: string;
          user_id?: string | null;
          session_id?: string | null;
          prompt?: string;
          date?: string | null;
          stops?: Json;
          travel_mode?: string;
          summary?: string;
          share_slug?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

// Convenience row types
export type Tenant = Database['public']['Tables']['tenants']['Row'];
export type Location = Database['public']['Tables']['locations']['Row'];
export type LocationImage = Database['public']['Tables']['location_images']['Row'];
export type Review = Database['public']['Tables']['reviews']['Row'];
export type Favourite = Database['public']['Tables']['favourites']['Row'];
export type Itinerary = Database['public']['Tables']['itineraries']['Row'];
export type TenantMember = Database['public']['Tables']['tenant_members']['Row'];

// Impact layer (migration-impact.sql)
export type CommunityProject = {
  id: string;
  slug: string;
  name: string;
  destination: string;
  description: string | null;
  photo: string | null;
  raised_cents: number;
  currency: string;
  created_at: string;
};
export type Profile = Database['public']['Tables']['profiles']['Row'];

// Extended types with joins
export type LocationWithImages = Location & {
  location_images: LocationImage[];
};

export type LocationFull = LocationWithImages & {
  reviews: Review[];
};
