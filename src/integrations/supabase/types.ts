export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.3"
  }
  public: {
    Tables: {
      admin_access_log: {
        Row: {
          admin_id: string
          created_at: string
          id: number
          path: string
        }
        ComputedFields: never
        Insert: {
          admin_id: string
          created_at?: string
          id?: never
          path: string
        }
        Update: {
          admin_id?: string
          created_at?: string
          id?: never
          path?: string
        }
        Relationships: []
      }
      admin_actions_log: {
        Row: {
          action: string
          admin_id: string
          created_at: string
          id: number
          metadata: Json | null
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_id: string
          created_at?: string
          id?: never
          metadata?: Json | null
          target_user_id?: string | null
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string
          id?: never
          metadata?: Json | null
          target_user_id?: string | null
        }
        Relationships: []
      }
      admin_notes: {
        Row: {
          author_id: string
          created_at: string
          id: number
          note: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          created_at?: string
          id?: never
          note: string
          user_id: string
        }
        Update: {
          author_id?: string
          created_at?: string
          id?: never
          note?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_segment_snapshots: {
        Row: {
          segment: string
          snapshot_date: string
          user_type: string
          users: number
        }
        ComputedFields: never
        Insert: {
          segment: string
          snapshot_date: string
          user_type: string
          users: number
        }
        Update: {
          segment?: string
          snapshot_date?: string
          user_type?: string
          users?: number
        }
        Relationships: []
      }
      ai_coach_messages: {
        Row: {
          archived_at: string | null
          blocks: NonNullable<Json>
          content: string
          created_at: string
          id: string
          quick_replies: NonNullable<Json>
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          blocks?: NonNullable<Json>
          content: string
          created_at?: string
          id?: string
          quick_replies?: NonNullable<Json>
          role: string
          user_id: string
        }
        Update: {
          archived_at?: string | null
          blocks?: NonNullable<Json>
          content?: string
          created_at?: string
          id?: string
          quick_replies?: NonNullable<Json>
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_coach_signals: {
        Row: {
          first_seen: string
          last_seen: string
          mentions: number
          signal: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          first_seen?: string
          last_seen?: string
          mentions?: number
          signal: string
          user_id: string
        }
        Update: {
          first_seen?: string
          last_seen?: string
          mentions?: number
          signal?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_coach_topic_stats: {
        Row: {
          mentions: number
          topic: string
          usage_date: string
        }
        ComputedFields: never
        Insert: {
          mentions?: number
          topic: string
          usage_date: string
        }
        Update: {
          mentions?: number
          topic?: string
          usage_date?: string
        }
        Relationships: []
      }
      ai_coach_usage: {
        Row: {
          replies: number
          updated_at: string
          usage_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          replies?: number
          updated_at?: string
          usage_date: string
          user_id: string
        }
        Update: {
          replies?: number
          updated_at?: string
          usage_date?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_feedback_log: {
        Row: {
          ai_suggestion: string
          created_at: string
          id: string
          input_text: string
          reasoning: string
          score: NonNullable<Json>
          section: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_suggestion: string
          created_at?: string
          id?: string
          input_text: string
          reasoning: string
          score?: NonNullable<Json>
          section: string
          user_id: string
        }
        Update: {
          ai_suggestion?: string
          created_at?: string
          id?: string
          input_text?: string
          reasoning?: string
          score?: NonNullable<Json>
          section?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_insights: {
        Row: {
          action_link: string | null
          created_at: string
          expires_at: string | null
          id: string
          insight_text: string
          priority: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_link?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          insight_text: string
          priority?: number
          user_id: string
        }
        Update: {
          action_link?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          insight_text?: string
          priority?: number
          user_id?: string
        }
        Relationships: []
      }
      ai_logs: {
        Row: {
          created_at: string
          error_flag: boolean
          expert: string
          id: string
          input_hash: string
          latency_ms: number | null
          model_used: string
          token_count: number | null
          user_id_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_flag?: boolean
          expert: string
          id?: string
          input_hash: string
          latency_ms?: number | null
          model_used: string
          token_count?: number | null
          user_id_hash: string
        }
        Update: {
          created_at?: string
          error_flag?: boolean
          expert?: string
          id?: string
          input_hash?: string
          latency_ms?: number | null
          model_used?: string
          token_count?: number | null
          user_id_hash?: string
        }
        Relationships: []
      }
      ai_mirror_reviews: {
        Row: {
          created_at: string
          hire_signal_score: number
          id: string
          manager_read: string
          risks: string[] | null
          source: string
          strengths: string[] | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hire_signal_score?: number
          id?: string
          manager_read: string
          risks?: string[] | null
          source: string
          strengths?: string[] | null
          user_id: string
        }
        Update: {
          created_at?: string
          hire_signal_score?: number
          id?: string
          manager_read?: string
          risks?: string[] | null
          source?: string
          strengths?: string[] | null
          user_id?: string
        }
        Relationships: []
      }
      broadcast_email_log: {
        Row: {
          campaign: string
          email: string
          sent_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign: string
          email: string
          sent_at?: string
          user_id: string
        }
        Update: {
          campaign?: string
          email?: string
          sent_at?: string
          user_id?: string
        }
        Relationships: []
      }
      business_onboarding_data: {
        Row: {
          business_services: string | null
          business_size: string | null
          company_logo: string | null
          company_name: string | null
          created_at: string
          id: string
          open_job_listings: Json | null
          role_function: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_services?: string | null
          business_size?: string | null
          company_logo?: string | null
          company_name?: string | null
          created_at?: string
          id?: string
          open_job_listings?: Json | null
          role_function?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          business_services?: string | null
          business_size?: string | null
          company_logo?: string | null
          company_name?: string | null
          created_at?: string
          id?: string
          open_job_listings?: Json | null
          role_function?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      business_profiles: {
        Row: {
          company_name: string
          company_size: string | null
          created_at: string
          description: string | null
          id: string
          industry: string | null
          location: string | null
          organization_id: string | null
          updated_at: string
          user_id: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          company_name: string
          company_size?: string | null
          created_at?: string
          description?: string | null
          id?: string
          industry?: string | null
          location?: string | null
          organization_id?: string | null
          updated_at?: string
          user_id: string
          website?: string | null
        }
        Update: {
          company_name?: string
          company_size?: string | null
          created_at?: string
          description?: string | null
          id?: string
          industry?: string | null
          location?: string | null
          organization_id?: string | null
          updated_at?: string
          user_id?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "business_profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      candidate_dossiers: {
        Row: {
          built_at: string
          digest: string
          facts: NonNullable<Json>
          mindset: NonNullable<Json>
          tags: string[]
          user_id: string
          version: string
        }
        ComputedFields: never
        Insert: {
          built_at?: string
          digest: string
          facts?: NonNullable<Json>
          mindset?: NonNullable<Json>
          tags?: string[]
          user_id: string
          version: string
        }
        Update: {
          built_at?: string
          digest?: string
          facts?: NonNullable<Json>
          mindset?: NonNullable<Json>
          tags?: string[]
          user_id?: string
          version?: string
        }
        Relationships: []
      }
      career_post_bookmarks: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "career_post_bookmarks_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "career_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      career_posts: {
        Row: {
          author_id: string
          author_name: string | null
          author_title: string | null
          body: string
          category: string
          created_at: string
          id: string
          image_path: string | null
          image_ratio: string | null
          title: string | null
          updated_at: string
          work_url: string | null
        }
        ComputedFields: never
        Insert: {
          author_id?: string
          author_name?: string | null
          author_title?: string | null
          body: string
          category?: string
          created_at?: string
          id?: string
          image_path?: string | null
          image_ratio?: string | null
          title?: string | null
          updated_at?: string
          work_url?: string | null
        }
        Update: {
          author_id?: string
          author_name?: string | null
          author_title?: string | null
          body?: string
          category?: string
          created_at?: string
          id?: string
          image_path?: string | null
          image_ratio?: string | null
          title?: string | null
          updated_at?: string
          work_url?: string | null
        }
        Relationships: []
      }
      catalogue_entries: {
        Row: {
          availability: string | null
          created_at: string
          id: string
          internship_ready: boolean
          is_active: boolean
          job_ready: boolean
          location: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          availability?: string | null
          created_at?: string
          id?: string
          internship_ready?: boolean
          is_active?: boolean
          job_ready?: boolean
          location?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          availability?: string | null
          created_at?: string
          id?: string
          internship_ready?: boolean
          is_active?: boolean
          job_ready?: boolean
          location?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      cert_answers: {
        Row: {
          ai_mirror_text: string | null
          created_at: string
          id: string
          points_awarded: number
          question_id: string
          response_time_sec: number | null
          selected_option_id: string
          session_id: string
          written_answer_text: string | null
        }
        ComputedFields: never
        Insert: {
          ai_mirror_text?: string | null
          created_at?: string
          id?: string
          points_awarded: number
          question_id: string
          response_time_sec?: number | null
          selected_option_id: string
          session_id: string
          written_answer_text?: string | null
        }
        Update: {
          ai_mirror_text?: string | null
          created_at?: string
          id?: string
          points_awarded?: number
          question_id?: string
          response_time_sec?: number | null
          selected_option_id?: string
          session_id?: string
          written_answer_text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cert_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "cert_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cert_answers_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "cert_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      cert_certifications: {
        Row: {
          created_at: string
          date_issued: string
          id: string
          level: Database["public"]["Enums"]["certification_level"]
          result_id: string
          sector: Database["public"]["Enums"]["exam_sector"]
          user_id: string
          verification_code: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date_issued?: string
          id?: string
          level?: Database["public"]["Enums"]["certification_level"]
          result_id: string
          sector: Database["public"]["Enums"]["exam_sector"]
          user_id: string
          verification_code: string
        }
        Update: {
          created_at?: string
          date_issued?: string
          id?: string
          level?: Database["public"]["Enums"]["certification_level"]
          result_id?: string
          sector?: Database["public"]["Enums"]["exam_sector"]
          user_id?: string
          verification_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "cert_certifications_result_id_fkey"
            columns: ["result_id"]
            isOneToOne: false
            referencedRelation: "cert_results"
            referencedColumns: ["id"]
          },
        ]
      }
      cert_questions: {
        Row: {
          category: Database["public"]["Enums"]["exam_category"]
          choices: NonNullable<Json>
          created_at: string
          guidance: string | null
          id: string
          max_words: number | null
          mirror_context: string
          mirror_role: string
          question_type: string | null
          randomize_order: boolean
          scenario: string
          sector: Database["public"]["Enums"]["exam_sector"]
          time_limit_seconds: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: Database["public"]["Enums"]["exam_category"]
          choices: NonNullable<Json>
          created_at?: string
          guidance?: string | null
          id?: string
          max_words?: number | null
          mirror_context: string
          mirror_role: string
          question_type?: string | null
          randomize_order?: boolean
          scenario: string
          sector: Database["public"]["Enums"]["exam_sector"]
          time_limit_seconds?: number | null
          updated_at?: string
        }
        Update: {
          category?: Database["public"]["Enums"]["exam_category"]
          choices?: NonNullable<Json>
          created_at?: string
          guidance?: string | null
          id?: string
          max_words?: number | null
          mirror_context?: string
          mirror_role?: string
          question_type?: string | null
          randomize_order?: boolean
          scenario?: string
          sector?: Database["public"]["Enums"]["exam_sector"]
          time_limit_seconds?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      cert_results: {
        Row: {
          ai_summary_text: string | null
          category_scores: NonNullable<Json>
          created_at: string
          focus_areas: string[] | null
          high_performer: boolean | null
          id: string
          insights: Json | null
          pass_fail: boolean
          per_question_reflections: Json | null
          sector: Database["public"]["Enums"]["exam_sector"]
          session_id: string
          strengths: string[] | null
          total_score: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_summary_text?: string | null
          category_scores: NonNullable<Json>
          created_at?: string
          focus_areas?: string[] | null
          high_performer?: boolean | null
          id?: string
          insights?: Json | null
          pass_fail: boolean
          per_question_reflections?: Json | null
          sector: Database["public"]["Enums"]["exam_sector"]
          session_id: string
          strengths?: string[] | null
          total_score: number
          user_id: string
        }
        Update: {
          ai_summary_text?: string | null
          category_scores?: NonNullable<Json>
          created_at?: string
          focus_areas?: string[] | null
          high_performer?: boolean | null
          id?: string
          insights?: Json | null
          pass_fail?: boolean
          per_question_reflections?: Json | null
          sector?: Database["public"]["Enums"]["exam_sector"]
          session_id?: string
          strengths?: string[] | null
          total_score?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cert_results_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "cert_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      cert_sessions: {
        Row: {
          created_at: string
          end_time: string | null
          id: string
          sector: Database["public"]["Enums"]["exam_sector"]
          selected_questions: NonNullable<Json>
          start_time: string
          status: Database["public"]["Enums"]["exam_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_time?: string | null
          id?: string
          sector: Database["public"]["Enums"]["exam_sector"]
          selected_questions: NonNullable<Json>
          start_time?: string
          status?: Database["public"]["Enums"]["exam_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          end_time?: string | null
          id?: string
          sector?: Database["public"]["Enums"]["exam_sector"]
          selected_questions?: NonNullable<Json>
          start_time?: string
          status?: Database["public"]["Enums"]["exam_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      chat_email_log: {
        Row: {
          email_type: string
          id: string
          sent_at: string | null
          thread_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          email_type: string
          id?: string
          sent_at?: string | null
          thread_id?: string | null
          user_id: string
        }
        Update: {
          email_type?: string
          id?: string
          sent_at?: string | null
          thread_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          read_at: string | null
          sender_display_name: string | null
          sender_id: string
          sender_org_id: string | null
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_display_name?: string | null
          sender_id: string
          sender_org_id?: string | null
          thread_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_display_name?: string | null
          sender_id?: string
          sender_org_id?: string | null
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "chat_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_threads: {
        Row: {
          connection_request_id: string | null
          context: Database["public"]["Enums"]["match_context"]
          created_at: string
          created_by: string
          id: string
          job_listing_id: string | null
          last_message_at: string | null
          match_id: string | null
          org_id: string | null
          participant_ids: string[]
          thread_status: string
        }
        ComputedFields: never
        Insert: {
          connection_request_id?: string | null
          context: Database["public"]["Enums"]["match_context"]
          created_at?: string
          created_by: string
          id?: string
          job_listing_id?: string | null
          last_message_at?: string | null
          match_id?: string | null
          org_id?: string | null
          participant_ids: string[]
          thread_status?: string
        }
        Update: {
          connection_request_id?: string | null
          context?: Database["public"]["Enums"]["match_context"]
          created_at?: string
          created_by?: string
          id?: string
          job_listing_id?: string | null
          last_message_at?: string | null
          match_id?: string | null
          org_id?: string | null
          participant_ids?: string[]
          thread_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_threads_connection_request_id_fkey"
            columns: ["connection_request_id"]
            isOneToOne: false
            referencedRelation: "connection_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_threads_job_listing_id_fkey"
            columns: ["job_listing_id"]
            isOneToOne: false
            referencedRelation: "job_listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_threads_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: true
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          created_at: string
          id: string
          industry: string | null
          location: string | null
          logo_url: string | null
          name: string
          size: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          industry?: string | null
          location?: string | null
          logo_url?: string | null
          name: string
          size?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          industry?: string | null
          location?: string | null
          logo_url?: string | null
          name?: string
          size?: string | null
        }
        Relationships: []
      }
      connection_requests: {
        Row: {
          created_at: string | null
          id: string
          intro_note: string | null
          job_listing_id: string | null
          recipient_id: string
          requester_id: string
          requester_org_id: string | null
          responded_at: string | null
          source: string
          status: string
          thread_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          intro_note?: string | null
          job_listing_id?: string | null
          recipient_id: string
          requester_id: string
          requester_org_id?: string | null
          responded_at?: string | null
          source?: string
          status?: string
          thread_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          intro_note?: string | null
          job_listing_id?: string | null
          recipient_id?: string
          requester_id?: string
          requester_org_id?: string | null
          responded_at?: string | null
          source?: string
          status?: string
          thread_id?: string | null
        }
        Relationships: []
      }
      content_video_marks: {
        Row: {
          saved: boolean
          updated_at: string
          user_id: string
          video_id: string
          watched: boolean
        }
        ComputedFields: never
        Insert: {
          saved?: boolean
          updated_at?: string
          user_id: string
          video_id: string
          watched?: boolean
        }
        Update: {
          saved?: boolean
          updated_at?: string
          user_id?: string
          video_id?: string
          watched?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "content_video_marks_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "content_videos"
            referencedColumns: ["id"]
          },
        ]
      }
      content_videos: {
        Row: {
          category: string | null
          created_at: string
          created_by: string | null
          description: string | null
          duration_seconds: number | null
          education_type: string | null
          external_link: string | null
          id: string
          industry: string | null
          is_promoted: boolean
          is_published: boolean
          mentor_id: string | null
          scenario: string | null
          source_type: Database["public"]["Enums"]["video_source_type"]
          storage_path: string | null
          thumbnail_url: string | null
          title: string
          transformation_promise: string | null
          updated_at: string
          youtube_url: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_seconds?: number | null
          education_type?: string | null
          external_link?: string | null
          id?: string
          industry?: string | null
          is_promoted?: boolean
          is_published?: boolean
          mentor_id?: string | null
          scenario?: string | null
          source_type?: Database["public"]["Enums"]["video_source_type"]
          storage_path?: string | null
          thumbnail_url?: string | null
          title: string
          transformation_promise?: string | null
          updated_at?: string
          youtube_url?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_seconds?: number | null
          education_type?: string | null
          external_link?: string | null
          id?: string
          industry?: string | null
          is_promoted?: boolean
          is_published?: boolean
          mentor_id?: string | null
          scenario?: string | null
          source_type?: Database["public"]["Enums"]["video_source_type"]
          storage_path?: string | null
          thumbnail_url?: string | null
          title?: string
          transformation_promise?: string | null
          updated_at?: string
          youtube_url?: string | null
        }
        Relationships: []
      }
      email_marketing_consents: {
        Row: {
          consented_at: string
          email: string
          source: string
          user_id: string
          wording: string
        }
        ComputedFields: never
        Insert: {
          consented_at?: string
          email: string
          source: string
          user_id: string
          wording: string
        }
        Update: {
          consented_at?: string
          email?: string
          source?: string
          user_id?: string
          wording?: string
        }
        Relationships: []
      }
      email_suppressions: {
        Row: {
          created_at: string
          email: string
          scope: string
          source: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          scope?: string
          source?: string
        }
        Update: {
          created_at?: string
          email?: string
          scope?: string
          source?: string
        }
        Relationships: []
      }
      event_campaigns: {
        Row: {
          accent: string
          brand_color: string | null
          company_questions: NonNullable<Json>
          cover_url: string | null
          created_at: string
          created_by: string | null
          ends_at: string | null
          event_date: string | null
          host_mark: string | null
          id: string
          is_published: boolean
          listing_status: string
          organization_id: string
          program: string | null
          registration_open: boolean
          role_style: string
          slug: string
          sponsors: NonNullable<Json>
          start_time: string | null
          starts_at: string | null
          student_questions: NonNullable<Json>
          time_note: string | null
          timezone: string
          title: string
          updated_at: string
          venue: string | null
          visual_key: string
          welcome: string | null
        }
        ComputedFields: never
        Insert: {
          accent?: string
          brand_color?: string | null
          company_questions?: NonNullable<Json>
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          event_date?: string | null
          host_mark?: string | null
          id?: string
          is_published?: boolean
          listing_status?: string
          organization_id: string
          program?: string | null
          registration_open?: boolean
          role_style?: string
          slug: string
          sponsors?: NonNullable<Json>
          start_time?: string | null
          starts_at?: string | null
          student_questions?: NonNullable<Json>
          time_note?: string | null
          timezone?: string
          title: string
          updated_at?: string
          venue?: string | null
          visual_key?: string
          welcome?: string | null
        }
        Update: {
          accent?: string
          brand_color?: string | null
          company_questions?: NonNullable<Json>
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          event_date?: string | null
          host_mark?: string | null
          id?: string
          is_published?: boolean
          listing_status?: string
          organization_id?: string
          program?: string | null
          registration_open?: boolean
          role_style?: string
          slug?: string
          sponsors?: NonNullable<Json>
          start_time?: string | null
          starts_at?: string | null
          student_questions?: NonNullable<Json>
          time_note?: string | null
          timezone?: string
          title?: string
          updated_at?: string
          venue?: string | null
          visual_key?: string
          welcome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_campaigns_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      event_connections: {
        Row: {
          campaign_id: string
          created_at: string
          id: string
          initiated_by: string
          method: string
          user_a: string
          user_b: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          id?: string
          initiated_by: string
          method: string
          user_a: string
          user_b: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          id?: string
          initiated_by?: string
          method?: string
          user_a?: string
          user_b?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_connections_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "event_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      event_contact_cards: {
        Row: {
          campaign_id: string
          created_at: string
          email: string | null
          headline: string | null
          id: string
          is_shared: boolean
          phone: string | null
          photo_url: string | null
          registration_id: string
          share_email: boolean
          share_org: boolean
          share_phone: boolean
          share_photo: boolean
          share_token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          email?: string | null
          headline?: string | null
          id?: string
          is_shared?: boolean
          phone?: string | null
          photo_url?: string | null
          registration_id: string
          share_email?: boolean
          share_org?: boolean
          share_phone?: boolean
          share_photo?: boolean
          share_token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          email?: string | null
          headline?: string | null
          id?: string
          is_shared?: boolean
          phone?: string | null
          photo_url?: string | null
          registration_id?: string
          share_email?: boolean
          share_org?: boolean
          share_phone?: boolean
          share_photo?: boolean
          share_token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_contact_cards_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "event_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_contact_cards_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: true
            referencedRelation: "event_registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      event_journey_progress: {
        Row: {
          completed_at: string | null
          created_at: string
          dismissed_at: string | null
          first_win_at: string | null
          id: string
          last_step: number
          prompt_seen_at: string | null
          started_at: string | null
          track: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          dismissed_at?: string | null
          first_win_at?: string | null
          id?: string
          last_step?: number
          prompt_seen_at?: string | null
          started_at?: string | null
          track: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          dismissed_at?: string | null
          first_win_at?: string | null
          id?: string
          last_step?: number
          prompt_seen_at?: string | null
          started_at?: string | null
          track?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      event_registrations: {
        Row: {
          answers: NonNullable<Json>
          campaign_id: string
          checked_in_at: string | null
          checked_in_by: string | null
          created_at: string
          email_attempts: number
          email_claimed_at: string | null
          email_last_error: string | null
          email_next_attempt_at: string | null
          email_sent_at: string | null
          email_status: string
          first_name: string
          guest_role: string
          id: string
          last_name: string
          organization_name: string | null
          pass_code: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          campaign_id: string
          checked_in_at?: string | null
          checked_in_by?: string | null
          created_at?: string
          email_attempts?: number
          email_claimed_at?: string | null
          email_last_error?: string | null
          email_next_attempt_at?: string | null
          email_sent_at?: string | null
          email_status?: string
          first_name: string
          guest_role: string
          id?: string
          last_name: string
          organization_name?: string | null
          pass_code: string
          updated_at?: string
          user_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          campaign_id?: string
          checked_in_at?: string | null
          checked_in_by?: string | null
          created_at?: string
          email_attempts?: number
          email_claimed_at?: string | null
          email_last_error?: string | null
          email_next_attempt_at?: string | null
          email_sent_at?: string | null
          email_status?: string
          first_name?: string
          guest_role?: string
          id?: string
          last_name?: string
          organization_name?: string | null
          pass_code?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_registrations_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "event_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      event_rsvp_drafts: {
        Row: {
          campaign_id: string
          created_at: string
          email: string
          expires_at: string
          id: string
          payload: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          payload: NonNullable<Json>
        }
        Update: {
          campaign_id?: string
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          payload?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "event_rsvp_drafts_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "event_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      growth_prompts: {
        Row: {
          action_label: string
          action_type: string
          created_at: string
          description: string
          id: string
          is_active: boolean
          order_index: number
          stage: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action_label?: string
          action_type?: string
          created_at?: string
          description: string
          id?: string
          is_active?: boolean
          order_index?: number
          stage: string
          title: string
          updated_at?: string
        }
        Update: {
          action_label?: string
          action_type?: string
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          order_index?: number
          stage?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      job_applications: {
        Row: {
          applicant_user_id: string
          cover_note: string | null
          created_at: string
          id: string
          job_id: string
          responded_at: string | null
          status: string
          updated_at: string
          viewed_at: string | null
        }
        ComputedFields: never
        Insert: {
          applicant_user_id: string
          cover_note?: string | null
          created_at?: string
          id?: string
          job_id: string
          responded_at?: string | null
          status?: string
          updated_at?: string
          viewed_at?: string | null
        }
        Update: {
          applicant_user_id?: string
          cover_note?: string | null
          created_at?: string
          id?: string
          job_id?: string
          responded_at?: string | null
          status?: string
          updated_at?: string
          viewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "job_applications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "job_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      job_applications_v2: {
        Row: {
          applicant_user_id: string
          cover_note: string | null
          created_at: string
          id: string
          job_id: string
          organization_id: string | null
          status: Database["public"]["Enums"]["application_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          applicant_user_id: string
          cover_note?: string | null
          created_at?: string
          id?: string
          job_id: string
          organization_id?: string | null
          status?: Database["public"]["Enums"]["application_status"]
          updated_at?: string
        }
        Update: {
          applicant_user_id?: string
          cover_note?: string | null
          created_at?: string
          id?: string
          job_id?: string
          organization_id?: string | null
          status?: Database["public"]["Enums"]["application_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_applications_v2_applicant_user_id_fkey"
            columns: ["applicant_user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "job_applications_v2_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "job_listings_v2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_applications_v2_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      job_interactions: {
        Row: {
          created_at: string
          id: string
          job_id: string
          type: Database["public"]["Enums"]["interaction_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          job_id: string
          type: Database["public"]["Enums"]["interaction_type"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          job_id?: string
          type?: Database["public"]["Enums"]["interaction_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_interactions_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "job_listings_v2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_interactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      job_listings: {
        Row: {
          business_id: string
          category: string | null
          created_at: string
          description: string | null
          expires_at: string | null
          id: string
          is_active: boolean
          is_remote: boolean | null
          job_image: string | null
          job_type: string | null
          location: string | null
          mode: Database["public"]["Enums"]["match_context"]
          organization_id: string | null
          salary_range: string | null
          target_user_types: string[] | null
          title: string
          top_skills: string[] | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          category?: string | null
          created_at?: string
          description?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          is_remote?: boolean | null
          job_image?: string | null
          job_type?: string | null
          location?: string | null
          mode: Database["public"]["Enums"]["match_context"]
          organization_id?: string | null
          salary_range?: string | null
          target_user_types?: string[] | null
          title: string
          top_skills?: string[] | null
          updated_at?: string
        }
        Update: {
          business_id?: string
          category?: string | null
          created_at?: string
          description?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          is_remote?: boolean | null
          job_image?: string | null
          job_type?: string | null
          location?: string | null
          mode?: Database["public"]["Enums"]["match_context"]
          organization_id?: string | null
          salary_range?: string | null
          target_user_types?: string[] | null
          title?: string
          top_skills?: string[] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_listings_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_listings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      job_listings_v2: {
        Row: {
          ai_summary_bullets: Json | null
          category: string
          company_id: string
          created_by: string | null
          description: string
          expires_at: string | null
          id: string
          image_url: string | null
          is_active: boolean
          is_remote: boolean | null
          job_type: Database["public"]["Enums"]["job_type"]
          location: string | null
          organization_id: string | null
          posted_at: string
          salary_range: string | null
          search_tsv: unknown
          skills_required: Json | null
          target_user_types: Json | null
          title: string
        }
        ComputedFields: never
        Insert: {
          ai_summary_bullets?: Json | null
          category: string
          company_id: string
          created_by?: string | null
          description: string
          expires_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_remote?: boolean | null
          job_type: Database["public"]["Enums"]["job_type"]
          location?: string | null
          organization_id?: string | null
          posted_at?: string
          salary_range?: string | null
          search_tsv?: unknown
          skills_required?: Json | null
          target_user_types?: Json | null
          title: string
        }
        Update: {
          ai_summary_bullets?: Json | null
          category?: string
          company_id?: string
          created_by?: string | null
          description?: string
          expires_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_remote?: boolean | null
          job_type?: Database["public"]["Enums"]["job_type"]
          location?: string | null
          organization_id?: string | null
          posted_at?: string
          salary_range?: string | null
          search_tsv?: unknown
          skills_required?: Json | null
          target_user_types?: Json | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_listings_v2_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_listings_v2_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "job_listings_v2_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      job_recommendations: {
        Row: {
          created_at: string
          job_id: string
          reason: string | null
          score: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          job_id: string
          reason?: string | null
          score: number
          user_id: string
        }
        Update: {
          created_at?: string
          job_id?: string
          reason?: string | null
          score?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_recommendations_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "job_listings_v2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_recommendations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      job_skills: {
        Row: {
          job_id: string
          skill_name: string
        }
        ComputedFields: never
        Insert: {
          job_id: string
          skill_name: string
        }
        Update: {
          job_id?: string
          skill_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_skills_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "job_listings_v2"
            referencedColumns: ["id"]
          },
        ]
      }
      match_summary_cache: {
        Row: {
          cache_key: string
          candidate_id: string
          created_at: string
          employer_key: string
          match_tier: string
          summary: string
        }
        ComputedFields: never
        Insert: {
          cache_key: string
          candidate_id: string
          created_at?: string
          employer_key: string
          match_tier: string
          summary: string
        }
        Update: {
          cache_key?: string
          candidate_id?: string
          created_at?: string
          employer_key?: string
          match_tier?: string
          summary?: string
        }
        Relationships: []
      }
      matches: {
        Row: {
          context: Database["public"]["Enums"]["match_context"]
          created_at: string
          id: string
          job_listing_id: string | null
          latest_activity_at: string
          user_a: string
          user_b: string
          user_high: string | null
          user_low: string | null
        }
        ComputedFields: never
        Insert: {
          context: Database["public"]["Enums"]["match_context"]
          created_at?: string
          id?: string
          job_listing_id?: string | null
          latest_activity_at?: string
          user_a: string
          user_b: string
          user_high?: never
          user_low?: never
        }
        Update: {
          context?: Database["public"]["Enums"]["match_context"]
          created_at?: string
          id?: string
          job_listing_id?: string | null
          latest_activity_at?: string
          user_a?: string
          user_b?: string
          user_high?: never
          user_low?: never
        }
        Relationships: [
          {
            foreignKeyName: "matches_job_listing_id_fkey"
            columns: ["job_listing_id"]
            isOneToOne: false
            referencedRelation: "job_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      mentor_documents: {
        Row: {
          created_at: string
          description: string | null
          file_kind: string
          file_name: string
          file_path: string
          file_size: number
          id: string
          industry: string | null
          is_published: boolean
          mentor_id: string
          scenario: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          file_kind: string
          file_name: string
          file_path: string
          file_size: number
          id?: string
          industry?: string | null
          is_published?: boolean
          mentor_id?: string
          scenario?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          file_kind?: string
          file_name?: string
          file_path?: string
          file_size?: number
          id?: string
          industry?: string | null
          is_published?: boolean
          mentor_id?: string
          scenario?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      mentor_profiles: {
        Row: {
          approval_status: string
          approved_at: string | null
          approved_by: string | null
          bio: string | null
          created_at: string
          display_name: string
          external_url: string | null
          id: string
          mentor_type: Database["public"]["Enums"]["mentor_type"]
          profile_image: string | null
          rejected_reason: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          bio?: string | null
          created_at?: string
          display_name: string
          external_url?: string | null
          id?: string
          mentor_type?: Database["public"]["Enums"]["mentor_type"]
          profile_image?: string | null
          rejected_reason?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string
          external_url?: string | null
          id?: string
          mentor_type?: Database["public"]["Enums"]["mentor_type"]
          profile_image?: string | null
          rejected_reason?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mentor_subscriptions: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          is_active: boolean
          price_xcg: number
          started_at: string
          tier: Database["public"]["Enums"]["subscription_tier"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          price_xcg?: number
          started_at?: string
          tier?: Database["public"]["Enums"]["subscription_tier"]
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          price_xcg?: number
          started_at?: string
          tier?: Database["public"]["Enums"]["subscription_tier"]
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          action_url: string | null
          created_at: string | null
          emailed_at: string | null
          expires_at: string | null
          id: string
          message: string
          metadata: Json | null
          read_at: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_url?: string | null
          created_at?: string | null
          emailed_at?: string | null
          expires_at?: string | null
          id?: string
          message: string
          metadata?: Json | null
          read_at?: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          action_url?: string | null
          created_at?: string | null
          emailed_at?: string | null
          expires_at?: string | null
          id?: string
          message?: string
          metadata?: Json | null
          read_at?: string | null
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string
        }
        Relationships: []
      }
      nudge_history: {
        Row: {
          email: string
          error: string | null
          id: string
          resend_message_id: string | null
          sent_at: string
          step: number
          template_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          email: string
          error?: string | null
          id?: string
          resend_message_id?: string | null
          sent_at?: string
          step: number
          template_key: string
          user_id: string
        }
        Update: {
          email?: string
          error?: string | null
          id?: string
          resend_message_id?: string | null
          sent_at?: string
          step?: number
          template_key?: string
          user_id?: string
        }
        Relationships: []
      }
      organization_audit_log: {
        Row: {
          action: string
          created_at: string
          id: string
          metadata: Json | null
          organization_id: string
          performed_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          id?: string
          metadata?: Json | null
          organization_id: string
          performed_by?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          metadata?: Json | null
          organization_id?: string
          performed_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_audit_log_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          organization_id: string
          role: string
          status: string
          token: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by: string
          organization_id: string
          role?: string
          status?: string
          token?: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          organization_id?: string
          role?: string
          status?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_memberships: {
        Row: {
          clerk_user_id: string | null
          created_at: string
          id: string
          invited_at: string | null
          invited_by: string | null
          is_active: boolean
          joined_at: string
          metadata: Json | null
          organization_id: string
          permissions: Json | null
          role: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          clerk_user_id?: string | null
          created_at?: string
          id?: string
          invited_at?: string | null
          invited_by?: string | null
          is_active?: boolean
          joined_at?: string
          metadata?: Json | null
          organization_id: string
          permissions?: Json | null
          role?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          clerk_user_id?: string | null
          created_at?: string
          id?: string
          invited_at?: string | null
          invited_by?: string | null
          is_active?: boolean
          joined_at?: string
          metadata?: Json | null
          organization_id?: string
          permissions?: Json | null
          role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_organization_memberships_user_profiles"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "organization_memberships_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          billing_status: string | null
          city: string | null
          clerk_org_id: string
          country: string | null
          created_at: string
          description: string | null
          domain: string | null
          id: string
          industry: string | null
          is_active: boolean
          logo_url: string | null
          name: string
          plan_type: string | null
          seat_limit: number | null
          settings: Json | null
          size_range: string | null
          slug: string
          updated_at: string
          verification_status: string | null
          verified_at: string | null
          verified_by: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          billing_status?: string | null
          city?: string | null
          clerk_org_id: string
          country?: string | null
          created_at?: string
          description?: string | null
          domain?: string | null
          id?: string
          industry?: string | null
          is_active?: boolean
          logo_url?: string | null
          name: string
          plan_type?: string | null
          seat_limit?: number | null
          settings?: Json | null
          size_range?: string | null
          slug: string
          updated_at?: string
          verification_status?: string | null
          verified_at?: string | null
          verified_by?: string | null
          website?: string | null
        }
        Update: {
          billing_status?: string | null
          city?: string | null
          clerk_org_id?: string
          country?: string | null
          created_at?: string
          description?: string | null
          domain?: string | null
          id?: string
          industry?: string | null
          is_active?: boolean
          logo_url?: string | null
          name?: string
          plan_type?: string | null
          seat_limit?: number | null
          settings?: Json | null
          size_range?: string | null
          slug?: string
          updated_at?: string
          verification_status?: string | null
          verified_at?: string | null
          verified_by?: string | null
          website?: string | null
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount_cents: number
          completed_at: string | null
          created_at: string
          currency: string
          expires_at: string | null
          id: string
          metadata: Json | null
          payment_type: string
          provider: string
          provider_metadata: Json | null
          provider_payment_id: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          completed_at?: string | null
          created_at?: string
          currency?: string
          expires_at?: string | null
          id?: string
          metadata?: Json | null
          payment_type: string
          provider?: string
          provider_metadata?: Json | null
          provider_payment_id?: string | null
          status?: string
          user_id: string
        }
        Update: {
          amount_cents?: number
          completed_at?: string | null
          created_at?: string
          currency?: string
          expires_at?: string | null
          id?: string
          metadata?: Json | null
          payment_type?: string
          provider?: string
          provider_metadata?: Json | null
          provider_payment_id?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      pricing_wall_events: {
        Row: {
          created_at: string
          details: Json | null
          id: number
          outcome: Database["public"]["Enums"]["wall_outcome"]
          user_id: string
          wall: Database["public"]["Enums"]["wall_type"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: Json | null
          id?: never
          outcome: Database["public"]["Enums"]["wall_outcome"]
          user_id: string
          wall: Database["public"]["Enums"]["wall_type"]
        }
        Update: {
          created_at?: string
          details?: Json | null
          id?: never
          outcome?: Database["public"]["Enums"]["wall_outcome"]
          user_id?: string
          wall?: Database["public"]["Enums"]["wall_type"]
        }
        Relationships: []
      }
      product_updates: {
        Row: {
          badge_color: string | null
          badge_text: string | null
          category: string
          created_at: string | null
          created_by: string | null
          description: string
          icon_name: string | null
          id: string
          image_url: string | null
          link_url: string | null
          published_at: string | null
          title: string
          updated_at: string | null
          version: string | null
        }
        ComputedFields: never
        Insert: {
          badge_color?: string | null
          badge_text?: string | null
          category: string
          created_at?: string | null
          created_by?: string | null
          description: string
          icon_name?: string | null
          id?: string
          image_url?: string | null
          link_url?: string | null
          published_at?: string | null
          title: string
          updated_at?: string | null
          version?: string | null
        }
        Update: {
          badge_color?: string | null
          badge_text?: string | null
          category?: string
          created_at?: string | null
          created_by?: string | null
          description?: string
          icon_name?: string | null
          id?: string
          image_url?: string | null
          link_url?: string | null
          published_at?: string | null
          title?: string
          updated_at?: string | null
          version?: string | null
        }
        Relationships: []
      }
      profile_completion_state: {
        Row: {
          completed_at: string | null
          created_at: string
          is_complete: boolean | null
          last_nudge_sent_at: string | null
          last_score_at: string
          missing_steps: NonNullable<Json>
          nudge_paused: boolean
          nudge_paused_until: string | null
          nudge_sequence_step: number
          score: number
          updated_at: string
          user_id: string
          user_type: string | null
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          is_complete?: never
          last_nudge_sent_at?: string | null
          last_score_at?: string
          missing_steps?: NonNullable<Json>
          nudge_paused?: boolean
          nudge_paused_until?: string | null
          nudge_sequence_step?: number
          score?: number
          updated_at?: string
          user_id: string
          user_type?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          is_complete?: never
          last_nudge_sent_at?: string | null
          last_score_at?: string
          missing_steps?: NonNullable<Json>
          nudge_paused?: boolean
          nudge_paused_until?: string | null
          nudge_sequence_step?: number
          score?: number
          updated_at?: string
          user_id?: string
          user_type?: string | null
        }
        Relationships: []
      }
      resource_progress: {
        Row: {
          best_score: number
          completed_at: string | null
          created_at: string
          id: string
          passed: boolean
          resource_slug: string
          total: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          best_score?: number
          completed_at?: string | null
          created_at?: string
          id?: string
          passed?: boolean
          resource_slug: string
          total?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          best_score?: number
          completed_at?: string | null
          created_at?: string
          id?: string
          passed?: boolean
          resource_slug?: string
          total?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      resume_designs: {
        Row: {
          created_at: string | null
          design_json: NonNullable<Json>
          global_styles: Json | null
          id: string
          is_default: boolean | null
          layout_settings: Json | null
          name: string
          template_id: string | null
          thumbnail_url: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          design_json: NonNullable<Json>
          global_styles?: Json | null
          id?: string
          is_default?: boolean | null
          layout_settings?: Json | null
          name?: string
          template_id?: string | null
          thumbnail_url?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          design_json?: NonNullable<Json>
          global_styles?: Json | null
          id?: string
          is_default?: boolean | null
          layout_settings?: Json | null
          name?: string
          template_id?: string | null
          thumbnail_url?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "resume_designs_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "resume_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      resume_exports: {
        Row: {
          created_at: string | null
          design_id: string | null
          expires_at: string | null
          file_hash: string
          file_url: string
          format: string
          id: string
          options: Json | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          design_id?: string | null
          expires_at?: string | null
          file_hash: string
          file_url: string
          format: string
          id?: string
          options?: Json | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          design_id?: string | null
          expires_at?: string | null
          file_hash?: string
          file_url?: string
          format?: string
          id?: string
          options?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "resume_exports_design_id_fkey"
            columns: ["design_id"]
            isOneToOne: false
            referencedRelation: "resume_designs"
            referencedColumns: ["id"]
          },
        ]
      }
      resume_print_jobs: {
        Row: {
          consumed_at: string | null
          created_at: string
          expires_at: string
          format: string
          id: string
          payload: NonNullable<Json>
          token_hash: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consumed_at?: string | null
          created_at?: string
          expires_at?: string
          format?: string
          id?: string
          payload: NonNullable<Json>
          token_hash: string
          user_id: string
        }
        Update: {
          consumed_at?: string | null
          created_at?: string
          expires_at?: string
          format?: string
          id?: string
          payload?: NonNullable<Json>
          token_hash?: string
          user_id?: string
        }
        Relationships: []
      }
      resume_section_components: {
        Row: {
          category: string
          created_at: string
          data_schema: NonNullable<Json>
          default_design_json: NonNullable<Json>
          description: string | null
          icon: string
          id: string
          is_active: boolean
          is_featured: boolean
          name: string
          thumbnail_url: string | null
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          data_schema?: NonNullable<Json>
          default_design_json?: NonNullable<Json>
          description?: string | null
          icon?: string
          id?: string
          is_active?: boolean
          is_featured?: boolean
          name: string
          thumbnail_url?: string | null
          type: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          data_schema?: NonNullable<Json>
          default_design_json?: NonNullable<Json>
          description?: string | null
          icon?: string
          id?: string
          is_active?: boolean
          is_featured?: boolean
          name?: string
          thumbnail_url?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      resume_sections: {
        Row: {
          component_type: string
          created_at: string
          custom_data: Json | null
          custom_design_json: Json | null
          id: string
          is_visible: boolean
          layout_config: NonNullable<Json>
          position: number
          resume_design_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          component_type: string
          created_at?: string
          custom_data?: Json | null
          custom_design_json?: Json | null
          id?: string
          is_visible?: boolean
          layout_config?: NonNullable<Json>
          position?: number
          resume_design_id: string
          updated_at?: string
        }
        Update: {
          component_type?: string
          created_at?: string
          custom_data?: Json | null
          custom_design_json?: Json | null
          id?: string
          is_visible?: boolean
          layout_config?: NonNullable<Json>
          position?: number
          resume_design_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "resume_sections_resume_design_id_fkey"
            columns: ["resume_design_id"]
            isOneToOne: false
            referencedRelation: "resume_designs"
            referencedColumns: ["id"]
          },
        ]
      }
      resume_templates: {
        Row: {
          category: string
          created_at: string | null
          description: string | null
          design_json: NonNullable<Json>
          id: string
          is_active: boolean | null
          is_featured: boolean | null
          name: string
          thumbnail_url: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string | null
          description?: string | null
          design_json: NonNullable<Json>
          id?: string
          is_active?: boolean | null
          is_featured?: boolean | null
          name: string
          thumbnail_url?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string
          created_at?: string | null
          description?: string | null
          design_json?: NonNullable<Json>
          id?: string
          is_active?: boolean | null
          is_featured?: boolean | null
          name?: string
          thumbnail_url?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      security_audit_log: {
        Row: {
          action_type: string
          created_at: string | null
          id: string
          ip_address: string | null
          record_id: string | null
          table_name: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          created_at?: string | null
          id?: string
          ip_address?: string | null
          record_id?: string | null
          table_name: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          action_type?: string
          created_at?: string | null
          id?: string
          ip_address?: string | null
          record_id?: string | null
          table_name?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      segment_email_log: {
        Row: {
          email_sent_at: string
          id: string
          new_segment: Database["public"]["Enums"]["user_color"]
          old_segment: Database["public"]["Enums"]["user_color"] | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          email_sent_at?: string
          id?: string
          new_segment: Database["public"]["Enums"]["user_color"]
          old_segment?: Database["public"]["Enums"]["user_color"] | null
          user_id: string
        }
        Update: {
          email_sent_at?: string
          id?: string
          new_segment?: Database["public"]["Enums"]["user_color"]
          old_segment?: Database["public"]["Enums"]["user_color"] | null
          user_id?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          amount_cents: number
          cancelled_at: string | null
          created_at: string
          currency: string
          current_period_end: string
          current_period_start: string
          id: string
          plan_type: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          cancelled_at?: string | null
          created_at?: string
          currency?: string
          current_period_end: string
          current_period_start?: string
          id?: string
          plan_type: string
          status?: string
          user_id: string
        }
        Update: {
          amount_cents?: number
          cancelled_at?: string | null
          created_at?: string
          currency?: string
          current_period_end?: string
          current_period_start?: string
          id?: string
          plan_type?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      swipes: {
        Row: {
          context: Database["public"]["Enums"]["match_context"]
          created_at: string
          direction: Database["public"]["Enums"]["swipe_direction"]
          id: string
          job_listing_id: string | null
          swiper_user_id: string
          target_user_id: string
        }
        ComputedFields: never
        Insert: {
          context: Database["public"]["Enums"]["match_context"]
          created_at?: string
          direction: Database["public"]["Enums"]["swipe_direction"]
          id?: string
          job_listing_id?: string | null
          swiper_user_id: string
          target_user_id: string
        }
        Update: {
          context?: Database["public"]["Enums"]["match_context"]
          created_at?: string
          direction?: Database["public"]["Enums"]["swipe_direction"]
          id?: string
          job_listing_id?: string | null
          swiper_user_id?: string
          target_user_id?: string
        }
        Relationships: []
      }
      user_90day_goal: {
        Row: {
          ai_interpretation: string | null
          assumptions: string[] | null
          clarity_level: string | null
          clarity_score: number | null
          created_at: string
          employer_relevance_score: number | null
          feedback: string | null
          follow_up_question: string | null
          goal_statement: string
          id: string
          initiative_type: string | null
          overall_strength: number | null
          risk_notes: string[] | null
          specificity_score: number | null
          success_metric: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_interpretation?: string | null
          assumptions?: string[] | null
          clarity_level?: string | null
          clarity_score?: number | null
          created_at?: string
          employer_relevance_score?: number | null
          feedback?: string | null
          follow_up_question?: string | null
          goal_statement: string
          id?: string
          initiative_type?: string | null
          overall_strength?: number | null
          risk_notes?: string[] | null
          specificity_score?: number | null
          success_metric?: string | null
          user_id: string
        }
        Update: {
          ai_interpretation?: string | null
          assumptions?: string[] | null
          clarity_level?: string | null
          clarity_score?: number | null
          created_at?: string
          employer_relevance_score?: number | null
          feedback?: string | null
          follow_up_question?: string | null
          goal_statement?: string
          id?: string
          initiative_type?: string | null
          overall_strength?: number | null
          risk_notes?: string[] | null
          specificity_score?: number | null
          success_metric?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          created_at: string | null
          credential_id: string | null
          credential_url: string | null
          date_achieved: string | null
          description: string
          display_order: number | null
          id: string
          is_featured: boolean | null
          organization: string | null
          title: string
          type: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          credential_id?: string | null
          credential_url?: string | null
          date_achieved?: string | null
          description: string
          display_order?: number | null
          id?: string
          is_featured?: boolean | null
          organization?: string | null
          title: string
          type: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          credential_id?: string | null
          credential_url?: string | null
          date_achieved?: string | null
          description?: string
          display_order?: number | null
          id?: string
          is_featured?: boolean | null
          organization?: string | null
          title?: string
          type?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_actions: {
        Row: {
          action_type: string
          created_at: string
          id: string
          metadata: Json | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          created_at?: string
          id?: string
          metadata?: Json | null
          user_id: string
        }
        Update: {
          action_type?: string
          created_at?: string
          id?: string
          metadata?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      user_answers: {
        Row: {
          age_group: string | null
          ai_onboarding_card: Json | null
          career_path: Database["public"]["Enums"]["career_path_type"] | null
          career_path_onboarding_completed: boolean | null
          created_at: string
          desired_outcome: string | null
          gender: string | null
          id: string
          identity: string | null
          onboarding_inputs: Json | null
          updated_at: string
          user_id: string
          user_type: string | null
        }
        ComputedFields: never
        Insert: {
          age_group?: string | null
          ai_onboarding_card?: Json | null
          career_path?: Database["public"]["Enums"]["career_path_type"] | null
          career_path_onboarding_completed?: boolean | null
          created_at?: string
          desired_outcome?: string | null
          gender?: string | null
          id?: string
          identity?: string | null
          onboarding_inputs?: Json | null
          updated_at?: string
          user_id: string
          user_type?: string | null
        }
        Update: {
          age_group?: string | null
          ai_onboarding_card?: Json | null
          career_path?: Database["public"]["Enums"]["career_path_type"] | null
          career_path_onboarding_completed?: boolean | null
          created_at?: string
          desired_outcome?: string | null
          gender?: string | null
          id?: string
          identity?: string | null
          onboarding_inputs?: Json | null
          updated_at?: string
          user_id?: string
          user_type?: string | null
        }
        Relationships: []
      }
      user_certifications: {
        Row: {
          assessment_score: number | null
          certified_at: string | null
          created_at: string
          id: string
          lansa_certified: boolean
          mini_project_url: string | null
          updated_at: string
          user_id: string
          verified: boolean
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          assessment_score?: number | null
          certified_at?: string | null
          created_at?: string
          id?: string
          lansa_certified?: boolean
          mini_project_url?: string | null
          updated_at?: string
          user_id: string
          verified?: boolean
          verified_by?: string | null
        }
        Update: {
          assessment_score?: number | null
          certified_at?: string | null
          created_at?: string
          id?: string
          lansa_certified?: boolean
          mini_project_url?: string | null
          updated_at?: string
          user_id?: string
          verified?: boolean
          verified_by?: string | null
        }
        Relationships: []
      }
      user_growth_progress: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          is_completed: boolean
          prompt_id: string
          updated_at: string
          user_id: string
          week_assigned: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          is_completed?: boolean
          prompt_id: string
          updated_at?: string
          user_id: string
          week_assigned?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          is_completed?: boolean
          prompt_id?: string
          updated_at?: string
          user_id?: string
          week_assigned?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_growth_progress_prompt_id_fkey"
            columns: ["prompt_id"]
            isOneToOne: false
            referencedRelation: "growth_prompts"
            referencedColumns: ["id"]
          },
        ]
      }
      user_growth_stats: {
        Row: {
          created_at: string
          current_prompt_assigned_at: string | null
          current_prompt_id: string | null
          current_stage: string
          current_streak: number
          id: string
          last_completion_date: string | null
          longest_streak: number
          total_completed: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_prompt_assigned_at?: string | null
          current_prompt_id?: string | null
          current_stage?: string
          current_streak?: number
          id?: string
          last_completion_date?: string | null
          longest_streak?: number
          total_completed?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_prompt_assigned_at?: string | null
          current_prompt_id?: string | null
          current_stage?: string
          current_streak?: number
          id?: string
          last_completion_date?: string | null
          longest_streak?: number
          total_completed?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_growth_stats_current_prompt_id_fkey"
            columns: ["current_prompt_id"]
            isOneToOne: false
            referencedRelation: "growth_prompts"
            referencedColumns: ["id"]
          },
        ]
      }
      user_job_preferences: {
        Row: {
          categories: string[] | null
          filtering_mode: string
          id: string
          is_remote_preferred: boolean | null
          job_types: string[] | null
          location_preferences: string[] | null
          preferences_set_at: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          categories?: string[] | null
          filtering_mode?: string
          id?: string
          is_remote_preferred?: boolean | null
          job_types?: string[] | null
          location_preferences?: string[] | null
          preferences_set_at?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          categories?: string[] | null
          filtering_mode?: string
          id?: string
          is_remote_preferred?: boolean | null
          job_types?: string[] | null
          location_preferences?: string[] | null
          preferences_set_at?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_job_prefs: {
        Row: {
          categories: Json | null
          job_types: Json | null
          remote_only: boolean | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          categories?: Json | null
          job_types?: Json | null
          remote_only?: boolean | null
          updated_at?: string
          user_id: string
        }
        Update: {
          categories?: Json | null
          job_types?: Json | null
          remote_only?: boolean | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_job_prefs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "user_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_migration_mapping: {
        Row: {
          clerk_user_id: string | null
          completed_at: string | null
          created_at: string
          id: string
          invited_at: string | null
          metadata: Json | null
          migration_status: string
          supabase_user_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          clerk_user_id?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          invited_at?: string | null
          metadata?: Json | null
          migration_status?: string
          supabase_user_id: string
          updated_at?: string
        }
        Update: {
          clerk_user_id?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          invited_at?: string | null
          metadata?: Json | null
          migration_status?: string
          supabase_user_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_power_skills: {
        Row: {
          ai_category: string | null
          business_value_type: string | null
          clarity_score: number | null
          created_at: string
          employer_relevance_score: number | null
          feedback: string | null
          follow_up_question: string | null
          id: string
          original_skill: string
          overall_strength: number | null
          reframed_skill: string | null
          specificity_score: number | null
          user_id: string
          value_statements: string[] | null
          value_tags: string[] | null
        }
        ComputedFields: never
        Insert: {
          ai_category?: string | null
          business_value_type?: string | null
          clarity_score?: number | null
          created_at?: string
          employer_relevance_score?: number | null
          feedback?: string | null
          follow_up_question?: string | null
          id?: string
          original_skill: string
          overall_strength?: number | null
          reframed_skill?: string | null
          specificity_score?: number | null
          user_id: string
          value_statements?: string[] | null
          value_tags?: string[] | null
        }
        Update: {
          ai_category?: string | null
          business_value_type?: string | null
          clarity_score?: number | null
          created_at?: string
          employer_relevance_score?: number | null
          feedback?: string | null
          follow_up_question?: string | null
          id?: string
          original_skill?: string
          overall_strength?: number | null
          reframed_skill?: string | null
          specificity_score?: number | null
          user_id?: string
          value_statements?: string[] | null
          value_tags?: string[] | null
        }
        Relationships: []
      }
      user_profile_certifications: {
        Row: {
          created_at: string
          credential_id: string | null
          credential_url: string | null
          description: string | null
          expiry_date: string | null
          id: string
          issue_date: string | null
          issuer: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credential_id?: string | null
          credential_url?: string | null
          description?: string | null
          expiry_date?: string | null
          id?: string
          issue_date?: string | null
          issuer: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          credential_id?: string | null
          credential_url?: string | null
          description?: string | null
          expiry_date?: string | null
          id?: string
          issue_date?: string | null
          issuer?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_profiles: {
        Row: {
          about_text: string | null
          academic_status: string | null
          age_group: string | null
          biggest_challenge: string | null
          career_goal_type: string | null
          career_intention_professional: string | null
          certification_paid_at: string | null
          certified: boolean | null
          clerk_user_id: string | null
          color_admin: Database["public"]["Enums"]["user_color"] | null
          color_auto: Database["public"]["Enums"]["user_color"] | null
          color_palette: Json | null
          cover_color: string | null
          created_at: string | null
          current_industry: string | null
          cv_imported_at: string | null
          cv_last_used: string | null
          cv_source_metadata: Json | null
          desired_outcome: string | null
          education: Json | null
          email: string | null
          experiences: Json | null
          field_of_study: string | null
          first_name: string | null
          gender: string | null
          highlight_color: string | null
          hire_rate_score: number | null
          identity: string | null
          intent: Database["public"]["Enums"]["intent_stage"] | null
          is_public: boolean
          languages: Json | null
          last_active_at: string | null
          last_name: string | null
          location: string | null
          major: string | null
          migration_status: string | null
          name: string | null
          onboarding_completed: boolean | null
          organization_id: string | null
          phone_number: string | null
          privacy_settings: Json | null
          professional_goal: string | null
          professional_stage: string | null
          profile_image: string | null
          score_breakdown: Json | null
          skills: string[] | null
          still_studying: boolean | null
          title: string | null
          updated_at: string | null
          user_id: string
          visible_to_employers: boolean | null
          work_experience_years: string | null
        }
        ComputedFields: never
        Insert: {
          about_text?: string | null
          academic_status?: string | null
          age_group?: string | null
          biggest_challenge?: string | null
          career_goal_type?: string | null
          career_intention_professional?: string | null
          certification_paid_at?: string | null
          certified?: boolean | null
          clerk_user_id?: string | null
          color_admin?: Database["public"]["Enums"]["user_color"] | null
          color_auto?: Database["public"]["Enums"]["user_color"] | null
          color_palette?: Json | null
          cover_color?: string | null
          created_at?: string | null
          current_industry?: string | null
          cv_imported_at?: string | null
          cv_last_used?: string | null
          cv_source_metadata?: Json | null
          desired_outcome?: string | null
          education?: Json | null
          email?: string | null
          experiences?: Json | null
          field_of_study?: string | null
          first_name?: string | null
          gender?: string | null
          highlight_color?: string | null
          hire_rate_score?: number | null
          identity?: string | null
          intent?: Database["public"]["Enums"]["intent_stage"] | null
          is_public?: boolean
          languages?: Json | null
          last_active_at?: string | null
          last_name?: string | null
          location?: string | null
          major?: string | null
          migration_status?: string | null
          name?: string | null
          onboarding_completed?: boolean | null
          organization_id?: string | null
          phone_number?: string | null
          privacy_settings?: Json | null
          professional_goal?: string | null
          professional_stage?: string | null
          profile_image?: string | null
          score_breakdown?: Json | null
          skills?: string[] | null
          still_studying?: boolean | null
          title?: string | null
          updated_at?: string | null
          user_id: string
          visible_to_employers?: boolean | null
          work_experience_years?: string | null
        }
        Update: {
          about_text?: string | null
          academic_status?: string | null
          age_group?: string | null
          biggest_challenge?: string | null
          career_goal_type?: string | null
          career_intention_professional?: string | null
          certification_paid_at?: string | null
          certified?: boolean | null
          clerk_user_id?: string | null
          color_admin?: Database["public"]["Enums"]["user_color"] | null
          color_auto?: Database["public"]["Enums"]["user_color"] | null
          color_palette?: Json | null
          cover_color?: string | null
          created_at?: string | null
          current_industry?: string | null
          cv_imported_at?: string | null
          cv_last_used?: string | null
          cv_source_metadata?: Json | null
          desired_outcome?: string | null
          education?: Json | null
          email?: string | null
          experiences?: Json | null
          field_of_study?: string | null
          first_name?: string | null
          gender?: string | null
          highlight_color?: string | null
          hire_rate_score?: number | null
          identity?: string | null
          intent?: Database["public"]["Enums"]["intent_stage"] | null
          is_public?: boolean
          languages?: Json | null
          last_active_at?: string | null
          last_name?: string | null
          location?: string | null
          major?: string | null
          migration_status?: string | null
          name?: string | null
          onboarding_completed?: boolean | null
          organization_id?: string | null
          phone_number?: string | null
          privacy_settings?: Json | null
          professional_goal?: string | null
          professional_stage?: string | null
          profile_image?: string | null
          score_breakdown?: Json | null
          skills?: string[] | null
          still_studying?: boolean | null
          title?: string | null
          updated_at?: string | null
          user_id?: string
          visible_to_employers?: boolean | null
          work_experience_years?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_profiles_public: {
        Row: {
          about_text: string | null
          achievements: Json | null
          biggest_challenge: string | null
          certifications: Json | null
          cover_color: string | null
          created_at: string
          education: Json | null
          email: string | null
          experiences: Json | null
          highlight_color: string | null
          languages: Json | null
          location: string | null
          name: string | null
          phone_number: string | null
          professional_goal: string | null
          profile_image: string | null
          skills: string[] | null
          title: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          about_text?: string | null
          achievements?: Json | null
          biggest_challenge?: string | null
          certifications?: Json | null
          cover_color?: string | null
          created_at?: string
          education?: Json | null
          email?: string | null
          experiences?: Json | null
          highlight_color?: string | null
          languages?: Json | null
          location?: string | null
          name?: string | null
          phone_number?: string | null
          professional_goal?: string | null
          profile_image?: string | null
          skills?: string[] | null
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          about_text?: string | null
          achievements?: Json | null
          biggest_challenge?: string | null
          certifications?: Json | null
          cover_color?: string | null
          created_at?: string
          education?: Json | null
          email?: string | null
          experiences?: Json | null
          highlight_color?: string | null
          languages?: Json | null
          location?: string | null
          name?: string | null
          phone_number?: string | null
          professional_goal?: string | null
          profile_image?: string | null
          skills?: string[] | null
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_projects: {
        Row: {
          created_at: string
          description: string | null
          end_date: string | null
          id: string
          is_featured: boolean | null
          start_date: string | null
          technologies: string[] | null
          title: string
          updated_at: string
          url: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          is_featured?: boolean | null
          start_date?: string | null
          technologies?: string[] | null
          title: string
          updated_at?: string
          url?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          is_featured?: boolean | null
          start_date?: string | null
          technologies?: string[] | null
          title?: string
          updated_at?: string
          url?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_resumes: {
        Row: {
          confidence_scores: Json | null
          created_at: string
          error_message: string | null
          extracted_data: Json | null
          file_size: number | null
          id: string
          original_filename: string
          parsing_source: string
          processed_at: string | null
          processing_status: string
          raw_response: Json | null
          sections_found: string[] | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          confidence_scores?: Json | null
          created_at?: string
          error_message?: string | null
          extracted_data?: Json | null
          file_size?: number | null
          id?: string
          original_filename: string
          parsing_source?: string
          processed_at?: string | null
          processing_status?: string
          raw_response?: Json | null
          sections_found?: string[] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          confidence_scores?: Json | null
          created_at?: string
          error_message?: string | null
          extracted_data?: Json | null
          file_size?: number | null
          id?: string
          original_filename?: string
          parsing_source?: string
          processed_at?: string | null
          processing_status?: string
          raw_response?: Json | null
          sections_found?: string[] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          is_organization_role: boolean | null
          organization_id: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_organization_role?: boolean | null
          organization_id?: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_organization_role?: boolean | null
          organization_id?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_seen_updates: {
        Row: {
          seen_at: string | null
          update_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          seen_at?: string | null
          update_id: string
          user_id: string
        }
        Update: {
          seen_at?: string | null
          update_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_seen_updates_update_id_fkey"
            columns: ["update_id"]
            isOneToOne: false
            referencedRelation: "product_updates"
            referencedColumns: ["id"]
          },
        ]
      }
      user_stories: {
        Row: {
          content: string
          created_at: string
          id: string
          is_active: boolean
          metadata: Json | null
          story_type: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_active?: boolean
          metadata?: Json | null
          story_type: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_active?: boolean
          metadata?: Json | null
          story_type?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      catalogue_students: {
        Row: {
          about_text: string | null
          certified_at: string | null
          cover_color: string | null
          highlight_color: string | null
          internship_ready: boolean | null
          job_ready: boolean | null
          lansa_certified: boolean | null
          location: string | null
          name: string | null
          professional_goal: string | null
          profile_image: string | null
          skills: string[] | null
          title: string | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      chat_participants_view: {
        Row: {
          name: string | null
          organization_id: string | null
          organization_logo: string | null
          organization_name: string | null
          profile_image: string | null
          title: string | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      admin_capture_segment_snapshot: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      admin_dataset: { Args: { p_kind: string }; Returns: Json }
      admin_dataset_data: { Args: { p_kind: string }; Returns: Json }
      admin_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_overview_data: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_require: { Args: Record<PropertyKey, never>; Returns: undefined }
      assign_user_color: {
        Args: { user_id_param: string }
        Returns: Database["public"]["Enums"]["user_color"]
      }
      backfill_last_active_at: {
        Args: Record<PropertyKey, never>
        Returns: {
          users_updated: number
        }[]
      }
      career_author_photos: {
        Args: { p_authors: string[] }
        Returns: {
          author_id: string
          photo_url: string
        }[]
      }
      check_mentor_document_limit: {
        Args: { _user_id: string }
        Returns: boolean
      }
      check_mentor_video_limit: { Args: { _user_id: string }; Returns: boolean }
      check_org_membership: {
        Args: { _organization_id: string; _roles?: string[]; _user_id: string }
        Returns: boolean
      }
      claim_event_rsvp_draft: { Args: { p_draft: string }; Returns: Json }
      coach_claim_reply: {
        Args: { p_limit: number; p_user: string }
        Returns: number
      }
      coach_note_signals: {
        Args: { p_signals: string[]; p_user: string }
        Returns: undefined
      }
      coach_note_topic: { Args: { p_topic: string }; Returns: undefined }
      coach_refund_reply: { Args: { p_user: string }; Returns: undefined }
      coach_today: { Args: Record<PropertyKey, never>; Returns: string }
      create_organization_with_owner: {
        Args: {
          p_description?: string
          p_domain?: string
          p_industry?: string
          p_logo_url?: string
          p_name: string
          p_size_range?: string
          p_website?: string
        }
        Returns: Json
      }
      discard_event_rsvp_draft: {
        Args: { p_draft: string }
        Returns: undefined
      }
      discover_candidates: {
        Args: {
          p_certified_only?: boolean
          p_context?: Database["public"]["Enums"]["match_context"]
          p_limit?: number
          p_skills?: string[]
        }
        Returns: {
          about_text: string
          achievements: Json
          biggest_challenge: string
          cert_sectors: string[]
          cover_color: string
          education: Json
          experiences: Json
          highlight_color: string
          is_certified: boolean
          languages: Json
          location: string
          name: string
          professional_goal: string
          profile_image: string
          skills: string[]
          title: string
          user_id: string
        }[]
      }
      event_check_in: {
        Args: { p_campaign_id: string; p_code: string }
        Returns: Json
      }
      event_connection_metrics: {
        Args: { p_campaign_id: string }
        Returns: Json
      }
      event_core_question_label: { Args: { p_label: string }; Returns: boolean }
      event_pass_retry_schedule: { Args: { p_on: boolean }; Returns: undefined }
      event_pass_wake: { Args: Record<PropertyKey, never>; Returns: undefined }
      event_reject_core_questions: { Args: { q: Json }; Returns: undefined }
      event_report: { Args: { p_campaign_id: string }; Returns: Json }
      event_requeue_pass_email: {
        Args: { p_registration: string }
        Returns: Json
      }
      event_validate_questions: { Args: { q: Json }; Returns: undefined }
      generate_cert_verification_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_event_card: { Args: { p_token: string }; Returns: Json }
      get_event_host_name: { Args: { p_slug: string }; Returns: string }
      get_profile_completion: { Args: { _user_id: string }; Returns: Json }
      get_received_employer_interest: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          direction: Database["public"]["Enums"]["swipe_direction"]
          id: string
          swiper_user_id: string
        }[]
      }
      get_users_with_auth_data: {
        Args: Record<PropertyKey, never>
        Returns: {
          email_confirmed_at: string
          last_sign_in_at: string
          user_id: string
        }[]
      }
      has_org_role: {
        Args: { _org_id: string; _role: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_event_organizer: {
        Args: { _campaign_id: string; _user_id: string }
        Returns: boolean
      }
      is_org_member: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      is_thread_participant: {
        Args: { _thread_id: string; _user_id: string }
        Returns: boolean
      }
      log_admin_action: {
        Args: { p_action: string; p_metadata?: Json; p_target_user_id?: string }
        Returns: undefined
      }
      log_org_action: {
        Args: {
          _action: string
          _metadata?: Json
          _org_id: string
          _performed_by: string
          _user_id: string
        }
        Returns: string
      }
      my_event_connections: {
        Args: Record<PropertyKey, never>
        Returns: {
          connection_id: string
          created_at: string
          email: string
          event_slug: string
          event_title: string
          first_name: string
          guest_role: string
          headline: string
          last_name: string
          organization_name: string
          phone: string
          photo_url: string
          share_token: string
        }[]
      }
      notification_display_name: { Args: { p_user: string }; Returns: string }
      recompute_profile_completion: {
        Args: { _user_id: string }
        Returns: undefined
      }
      register_for_event: {
        Args: {
          p_answers: Json
          p_first_name: string
          p_last_name: string
          p_organization_name: string
          p_role: string
          p_slug: string
        }
        Returns: Json
      }
      save_event_card: {
        Args: {
          p_campaign_id: string
          p_headline: string
          p_is_shared: boolean
          p_phone: string
          p_photo_url: string
          p_share_email: boolean
          p_share_org: boolean
          p_share_phone: boolean
          p_share_photo: boolean
        }
        Returns: Json
      }
      save_event_connection: {
        Args: { p_method: string; p_token: string }
        Returns: Json
      }
      save_event_rsvp_draft: {
        Args: { p_email: string; p_payload: Json; p_slug: string }
        Returns: string
      }
      start_certification_exam: {
        Args: { p_sector: Database["public"]["Enums"]["exam_sector"] }
        Returns: Json
      }
      sync_last_sign_in_to_profile: {
        Args: { p_signed_in_at?: string; p_user_id: string }
        Returns: undefined
      }
      update_all_user_colors: {
        Args: Record<PropertyKey, never>
        Returns: {
          green_count: number
          orange_count: number
          purple_count: number
          red_count: number
          total_updated: number
        }[]
      }
      verify_certification: { Args: { p_code: string }; Returns: Json }
    }
    Enums: {
      app_role:
        | "admin"
        | "business"
        | "student"
        | "org_owner"
        | "org_admin"
        | "org_manager"
        | "org_member"
        | "employer"
      application_status: "pending" | "accepted" | "declined" | "withdrawn"
      career_path_type:
        | "student"
        | "visionary"
        | "entrepreneur"
        | "freelancer"
        | "business"
      certification_level: "standard" | "high_performer"
      exam_category:
        | "mindset"
        | "workplace_intelligence"
        | "performance_habits"
        | "applied_thinking"
      exam_sector: "office" | "service" | "technical" | "digital"
      exam_status: "in_progress" | "completed" | "abandoned"
      intent_stage: "upgrade_ready" | "downgrade_risk" | "cancel_risk" | "none"
      interaction_type: "view" | "save" | "apply" | "ignore" | "share"
      job_type: "full_time" | "part_time" | "contract" | "internship"
      match_context: "employee" | "internship" | "job"
      mentor_type: "teacher" | "coach" | "organization"
      notification_type:
        | "org_request_received"
        | "org_request_approved"
        | "org_request_rejected"
        | "org_invitation_received"
        | "org_member_joined"
        | "org_role_changed"
        | "job_application_received"
        | "job_application_status_changed"
        | "match_created"
        | "message_received"
        | "system_update"
        | "chat_request_received"
        | "chat_request_accepted"
        | "chat_request_declined"
        | "employer_interest_received"
        | "employer_nudge_received"
      subscription_tier: "free" | "starter" | "pro"
      swipe_direction: "right" | "left" | "nudge"
      user_color: "purple" | "green" | "orange" | "red"
      video_source_type: "youtube" | "native"
      wall_outcome: "fired" | "info_opened" | "paid" | "dismissed" | "ignored"
      wall_type: "certification"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "admin",
        "business",
        "student",
        "org_owner",
        "org_admin",
        "org_manager",
        "org_member",
        "employer",
      ],
      application_status: ["pending", "accepted", "declined", "withdrawn"],
      career_path_type: [
        "student",
        "visionary",
        "entrepreneur",
        "freelancer",
        "business",
      ],
      certification_level: ["standard", "high_performer"],
      exam_category: [
        "mindset",
        "workplace_intelligence",
        "performance_habits",
        "applied_thinking",
      ],
      exam_sector: ["office", "service", "technical", "digital"],
      exam_status: ["in_progress", "completed", "abandoned"],
      intent_stage: ["upgrade_ready", "downgrade_risk", "cancel_risk", "none"],
      interaction_type: ["view", "save", "apply", "ignore", "share"],
      job_type: ["full_time", "part_time", "contract", "internship"],
      match_context: ["employee", "internship", "job"],
      mentor_type: ["teacher", "coach", "organization"],
      notification_type: [
        "org_request_received",
        "org_request_approved",
        "org_request_rejected",
        "org_invitation_received",
        "org_member_joined",
        "org_role_changed",
        "job_application_received",
        "job_application_status_changed",
        "match_created",
        "message_received",
        "system_update",
        "chat_request_received",
        "chat_request_accepted",
        "chat_request_declined",
        "employer_interest_received",
        "employer_nudge_received",
      ],
      subscription_tier: ["free", "starter", "pro"],
      swipe_direction: ["right", "left", "nudge"],
      user_color: ["purple", "green", "orange", "red"],
      video_source_type: ["youtube", "native"],
      wall_outcome: ["fired", "info_opened", "paid", "dismissed", "ignored"],
      wall_type: ["certification"],
    },
  },
} as const
