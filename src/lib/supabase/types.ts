export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type ItemKind = "book" | "link" | "file" | "photo";

export type UploadKind = "book" | "file" | "photo";

export type Database = {
  public: {
    Tables: {
      subjects: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      modules: {
        Row: {
          id: string;
          user_id: string;
          subject_id: string;
          module_number: number;
          name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          subject_id: string;
          module_number: number;
          name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          subject_id?: string;
          module_number?: number;
          name?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      subject_shares: {
        Row: {
          id: string;
          owner_id: string;
          subject_id: string;
          subject_name: string;
          recipient_email: string;
          status: "pending" | "accepted" | "declined";
          payload: Json;
          created_at: string;
          accepted_at: string | null;
        };
        Insert: {
          id?: string;
          owner_id?: string;
          subject_id: string;
          subject_name: string;
          recipient_email: string;
          status?: "pending" | "accepted" | "declined";
          payload: Json;
          created_at?: string;
          accepted_at?: string | null;
        };
        Update: {
          id?: string;
          owner_id?: string;
          subject_id?: string;
          subject_name?: string;
          recipient_email?: string;
          status?: "pending" | "accepted" | "declined";
          payload?: Json;
          created_at?: string;
          accepted_at?: string | null;
        };
        Relationships: [];
      };
      items: {
        Row: {
          id: string;
          user_id: string;
          module_id: string;
          kind: ItemKind;
          title: string;
          description: string | null;
          url: string | null;
          storage_path: string | null;
          mime_type: string | null;
          size_bytes: number | null;
          extracted_text: string | null;
          search_vector: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          module_id: string;
          kind: ItemKind;
          title: string;
          description?: string | null;
          url?: string | null;
          storage_path?: string | null;
          mime_type?: string | null;
          size_bytes?: number | null;
          extracted_text?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          module_id?: string;
          kind?: ItemKind;
          title?: string;
          description?: string | null;
          url?: string | null;
          storage_path?: string | null;
          mime_type?: string | null;
          size_bytes?: number | null;
          extracted_text?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      consume_rate_limit: {
        Args: { p_key: string; p_limit: number; p_window_seconds: number };
        Returns: { allowed: boolean; remaining: number; retry_after_seconds: number }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
