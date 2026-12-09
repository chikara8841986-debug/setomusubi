export type UserRole = 'business' | 'msw' | 'admin' | 'personal' | 'staff'

export type Equipment = 'ambulatory' | 'wheelchair' | 'reclining_wheelchair' | 'stretcher'

export type ReservationStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'rejected'

export type SubscriptionStatus = 'none' | 'trialing' | 'active' | 'past_due' | 'canceled'

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          role: UserRole
          line_user_id: string | null
          notify_line: boolean
          notify_email: boolean
          line_link_code: string | null
          line_link_code_expires_at: string | null
          created_at: string
        }
        Insert: {
          id: string
          role: UserRole
          line_user_id?: string | null
          notify_line?: boolean
          notify_email?: boolean
          line_link_code?: string | null
          line_link_code_expires_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          role?: UserRole
          line_user_id?: string | null
          notify_line?: boolean
          notify_email?: boolean
          line_link_code?: string | null
          line_link_code_expires_at?: string | null
        }
        Relationships: []
      }
      businesses: {
        Row: {
          id: string
          user_id: string
          name: string
          address: string | null
          phone: string | null
          service_areas: string[]
          business_hours_start: string | null
          business_hours_end: string | null
          closed_days: number[]
          has_wheelchair: boolean
          has_reclining_wheelchair: boolean
          has_stretcher: boolean
          rental_wheelchair: boolean
          rental_reclining_wheelchair: boolean
          rental_stretcher: boolean
          has_female_caregiver: boolean
          long_distance: boolean
          same_day: boolean
          escort_in_hospital: boolean
          medicine_pickup: boolean
          relay_consultation: boolean
          qualifications: string | null
          pricing: string | null
          cancel_phone: string | null
          website_url: string | null
          profile_image_url: string | null
          vehicle_image_urls: string[]
          pr_text: string | null
          approved: boolean
          stripe_customer_id: string | null
          subscription_status: SubscriptionStatus
          subscription_period_end: string | null
          trial_ends_at: string | null
          stripe_subscription_id: string | null
          stripe_vehicle_item_id: string | null
          custom_base_price: number | null
          custom_per_vehicle_price: number | null
          stripe_coupon_id: string | null
          past_due_since: string | null
          buffer_minutes: number
          accepts_personal_requests: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          address?: string | null
          phone?: string | null
          service_areas?: string[]
          business_hours_start?: string | null
          business_hours_end?: string | null
          closed_days?: number[]
          has_wheelchair?: boolean
          has_reclining_wheelchair?: boolean
          has_stretcher?: boolean
          rental_wheelchair?: boolean
          rental_reclining_wheelchair?: boolean
          rental_stretcher?: boolean
          has_female_caregiver?: boolean
          long_distance?: boolean
          same_day?: boolean
          escort_in_hospital?: boolean
          medicine_pickup?: boolean
          relay_consultation?: boolean
          qualifications?: string | null
          pricing?: string | null
          cancel_phone?: string | null
          website_url?: string | null
          profile_image_url?: string | null
          vehicle_image_urls?: string[]
          pr_text?: string | null
          approved?: boolean
          stripe_customer_id?: string | null
          subscription_status?: SubscriptionStatus
          subscription_period_end?: string | null
          trial_ends_at?: string | null
          stripe_subscription_id?: string | null
          stripe_vehicle_item_id?: string | null
          custom_base_price?: number | null
          custom_per_vehicle_price?: number | null
          stripe_coupon_id?: string | null
          past_due_since?: string | null
          buffer_minutes?: number
          accepts_personal_requests?: boolean
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          address?: string | null
          phone?: string | null
          service_areas?: string[]
          business_hours_start?: string | null
          business_hours_end?: string | null
          closed_days?: number[]
          has_wheelchair?: boolean
          has_reclining_wheelchair?: boolean
          has_stretcher?: boolean
          rental_wheelchair?: boolean
          rental_reclining_wheelchair?: boolean
          rental_stretcher?: boolean
          has_female_caregiver?: boolean
          long_distance?: boolean
          same_day?: boolean
          escort_in_hospital?: boolean
          medicine_pickup?: boolean
          relay_consultation?: boolean
          qualifications?: string | null
          pricing?: string | null
          cancel_phone?: string | null
          website_url?: string | null
          profile_image_url?: string | null
          vehicle_image_urls?: string[]
          pr_text?: string | null
          approved?: boolean
          stripe_customer_id?: string | null
          subscription_status?: SubscriptionStatus
          subscription_period_end?: string | null
          trial_ends_at?: string | null
          stripe_subscription_id?: string | null
          stripe_vehicle_item_id?: string | null
          custom_base_price?: number | null
          custom_per_vehicle_price?: number | null
          stripe_coupon_id?: string | null
          past_due_since?: string | null
          buffer_minutes?: number
          accepts_personal_requests?: boolean
        }
        Relationships: []
      }
      hospitals: {
        Row: {
          id: string
          user_id: string
          name: string
          address: string | null
          phone: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          address?: string | null
          phone?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          address?: string | null
          phone?: string | null
        }
        Relationships: []
      }
      msw_contacts: {
        Row: {
          id: string
          hospital_id: string
          name: string
          created_at: string
        }
        Insert: {
          id?: string
          hospital_id: string
          name: string
        }
        Update: {
          id?: string
          hospital_id?: string
          name?: string
        }
        Relationships: []
      }
      favorites: {
        Row: {
          id: string
          hospital_id: string
          business_id: string
          created_at: string
        }
        Insert: {
          id?: string
          hospital_id: string
          business_id: string
        }
        Update: {
          id?: string
          hospital_id?: string
          business_id?: string
        }
        Relationships: []
      }
      inquiries: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          name: string
          email: string
          body: string
          user_id: string | null
          status: 'new' | 'in_progress' | 'done'
          website: string | null
          client_ip: string | null
        }
        Insert: {
          id?: string
          name: string
          email: string
          body: string
          user_id?: string | null
          website?: string | null
        }
        Update: {
          status?: 'new' | 'in_progress' | 'done'
        }
        Relationships: []
      }
      vehicles: {
        Row: {
          id: string
          business_id: string
          name: string
          notes: string | null
          active: boolean
          sort_order: number
          has_wheelchair: boolean
          has_reclining_wheelchair: boolean
          has_stretcher: boolean
          companion_capacity: number | null
          rental_wheelchair: boolean
          rental_reclining_wheelchair: boolean
          rental_stretcher: boolean
          created_at: string
        }
        Insert: {
          id?: string
          business_id: string
          name: string
          notes?: string | null
          active?: boolean
          sort_order?: number
          has_wheelchair?: boolean
          has_reclining_wheelchair?: boolean
          has_stretcher?: boolean
          companion_capacity?: number | null
          rental_wheelchair?: boolean
          rental_reclining_wheelchair?: boolean
          rental_stretcher?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          business_id?: string
          name?: string
          notes?: string | null
          active?: boolean
          sort_order?: number
          has_wheelchair?: boolean
          has_reclining_wheelchair?: boolean
          has_stretcher?: boolean
          companion_capacity?: number | null
          rental_wheelchair?: boolean
          rental_reclining_wheelchair?: boolean
          rental_stretcher?: boolean
          created_at?: string
        }
        Relationships: []
      }
      occupied_slots: {
        Row: {
          id: string
          vehicle_id: string
          date: string
          start_time: string
          end_time: string
          reservation_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          vehicle_id: string
          date: string
          start_time: string
          end_time: string
          reservation_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          vehicle_id?: string
          date?: string
          start_time?: string
          end_time?: string
          reservation_id?: string | null
          created_at?: string
        }
        Relationships: []
      }
      availability_slots: {
        Row: {
          id: string
          business_id: string
          date: string
          start_time: string
          end_time: string
          is_available: boolean
          capacity: number
          confirmed_count: number
          created_at: string
        }
        Insert: {
          id?: string
          business_id: string
          date: string
          start_time: string
          end_time: string
          is_available?: boolean
          capacity?: number
          confirmed_count?: number
        }
        Update: {
          id?: string
          business_id?: string
          date?: string
          start_time?: string
          end_time?: string
          is_available?: boolean
          capacity?: number
          confirmed_count?: number
        }
        Relationships: []
      }
      reservations: {
        Row: {
          id: string
          business_id: string
          hospital_id: string | null
          requester_user_id: string | null
          slot_id: string | null
          vehicle_id: string | null
          source: string
          caller_name: string | null
          caller_phone: string | null
          contact_name: string
          patient_name: string
          patient_address: string
          destination: string
          equipment: Equipment
          equipment_rental: boolean
          notes: string | null
          reservation_date: string
          start_time: string
          end_time: string
          status: ReservationStatus
          reminder_sent: boolean
          ward: string | null
          room_number: string | null
          has_companion: boolean
          companion_count: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          business_id: string
          hospital_id?: string | null
          requester_user_id?: string | null
          slot_id?: string | null
          vehicle_id?: string | null
          source?: string
          caller_name?: string | null
          caller_phone?: string | null
          contact_name: string
          patient_name: string
          patient_address: string
          destination: string
          equipment: Equipment
          equipment_rental?: boolean
          notes?: string | null
          reservation_date: string
          start_time: string
          end_time: string
          status?: ReservationStatus
          reminder_sent?: boolean
          ward?: string | null
          room_number?: string | null
          has_companion?: boolean
          companion_count?: number
        }
        Update: {
          id?: string
          business_id?: string
          hospital_id?: string | null
          requester_user_id?: string | null
          slot_id?: string | null
          vehicle_id?: string | null
          source?: string
          caller_name?: string | null
          caller_phone?: string | null
          contact_name?: string
          patient_name?: string
          patient_address?: string
          destination?: string
          equipment?: Equipment
          equipment_rental?: boolean
          notes?: string | null
          reservation_date?: string
          start_time?: string
          end_time?: string
          status?: ReservationStatus
          reminder_sent?: boolean
          ward?: string | null
          room_number?: string | null
          has_companion?: boolean
          companion_count?: number
        }
        Relationships: []
      }
      billing_events: {
        Row: {
          id: string
          business_id: string
          reservation_id: string | null
          event_type: 'reservation_fee' | 'subscription'
          amount: number
          stripe_invoice_id: string | null
          stripe_payment_intent_id: string | null
          status: 'pending' | 'paid' | 'failed' | 'waived'
          created_at: string
        }
        Insert: {
          id?: string
          business_id: string
          reservation_id?: string | null
          event_type: 'reservation_fee' | 'subscription'
          amount?: number
          stripe_invoice_id?: string | null
          stripe_payment_intent_id?: string | null
          status?: 'pending' | 'paid' | 'failed' | 'waived'
          created_at?: string
        }
        Update: {
          id?: string
          business_id?: string
          reservation_id?: string | null
          event_type?: 'reservation_fee' | 'subscription'
          amount?: number
          stripe_invoice_id?: string | null
          stripe_payment_intent_id?: string | null
          status?: 'pending' | 'paid' | 'failed' | 'waived'
          created_at?: string
        }
        Relationships: []
      }
    }  // Tables
    Views: Record<string, never>
    Functions: {
      generate_line_link_code: {
        Args: Record<string, never>
        Returns: string
      }
      approve_reservation: {
        Args: { p_reservation_id: string }
        Returns: number
      }
      reject_reservation: {
        Args: { p_reservation_id: string }
        Returns: void
      }
      complete_reservation: {
        Args: { p_reservation_id: string }
        Returns: void
      }
      cancel_reservation_by_msw: {
        Args: { p_reservation_id: string }
        Returns: void
      }
      cancel_reservation_by_business: {
        Args: { p_reservation_id: string }
        Returns: void
      }
      cancel_reservation_by_personal: {
        Args: { p_reservation_id: string }
        Returns: void
      }
      expire_reservation: {
        Args: { p_reservation_id: string }
        Returns: void
      }
      create_phone_reservation: {
        Args: {
          p_date: string
          p_start_time: string
          p_end_time: string
          p_caller_name: string
          p_caller_phone: string
          p_patient_name: string
          p_patient_address: string
          p_destination: string
          p_equipment: Equipment
          p_equipment_rental: boolean
          p_notes: string
          p_vehicle_id: string
        }
        Returns: string
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

// Helper types
export type Business = Database['public']['Tables']['businesses']['Row']
export type Hospital = Database['public']['Tables']['hospitals']['Row']
export type MswContact = Database['public']['Tables']['msw_contacts']['Row']
export type AvailabilitySlot = Database['public']['Tables']['availability_slots']['Row']
export type Reservation = Database['public']['Tables']['reservations']['Row']
export type Profile = Database['public']['Tables']['profiles']['Row']
export type Favorite = Database['public']['Tables']['favorites']['Row']
export type Vehicle = Database['public']['Tables']['vehicles']['Row']
export type OccupiedSlot = Database['public']['Tables']['occupied_slots']['Row']
export type BillingEvent = Database['public']['Tables']['billing_events']['Row']
export type Inquiry = Database['public']['Tables']['inquiries']['Row']
