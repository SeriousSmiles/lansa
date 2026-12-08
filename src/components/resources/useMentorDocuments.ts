import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { documentProblem, fileKindOf, type FileKind } from '@/lib/resources/resourceLibraryModel';

export interface MentorDocument {
  id: string; mentor_id: string; title: string; description: string | null; industry: string | null; scenario: string | null;
  file_path: string; file_name: string; file_size: number; file_kind: FileKind; is_published: boolean; created_at: string;
}
export interface MentorName { user_id: string; display_name: string; profile_image: string | null }

const BUCKET = 'mentor-documents';
const table = () => (supabase as any).from('mentor_documents');

/** Documents every signed-in member may open: published, by an approved mentor (enforced by the database). */
export function usePublishedDocuments() {
  return useQuery({
    queryKey: ['mentor-documents', 'published'],
    queryFn: async () => {
      const { data, error } = await table().select('*').eq('is_published', true).order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as MentorDocument[];
    },
  });
}

/** Names and photos of approved mentors, for by-lines. */
export function useMentorNames(ids: string[]) {
  const key = [...new Set(ids)].sort();
  return useQuery({
    queryKey: ['mentor-names', key],
    enabled: key.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.from('mentor_profiles').select('user_id, display_name, profile_image').in('user_id', key);
      if (error) throw error;
      return Object.fromEntries(((data ?? []) as MentorName[]).map((m) => [m.user_id, m])) as Record<string, MentorName>;
    },
  });
}

/** Opens a short-lived download link; the file itself stays private. */
export async function downloadMentorDocument(doc: Pick<MentorDocument, 'file_path' | 'file_name'>) {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(doc.file_path, 60, { download: doc.file_name });
  if (error || !data?.signedUrl) throw error ?? new Error('No download link');
  const a = document.createElement('a');
  a.href = data.signedUrl;
  a.download = doc.file_name;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function useMyDocuments() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['mentor-documents', 'mine', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await table().select('*').eq('mentor_id', user!.id).order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as MentorDocument[];
    },
  });
}

export interface NewDocument { title: string; description: string; industry: string | null; scenario: string | null; file: File; publish: boolean }

export function useDocumentActions() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ['mentor-documents'] });

  const create = useMutation({
    mutationFn: async (d: NewDocument) => {
      if (!user?.id) throw new Error('Please sign in again.');
      const problem = documentProblem({ title: d.title, description: d.description, fileName: d.file.name, fileSize: d.file.size });
      if (problem) throw new Error(problem);
      const ext = d.file.name.toLowerCase().match(/\.([a-z0-9]+)$/)![1];
      const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
      const up = await supabase.storage.from(BUCKET).upload(path, d.file, { contentType: d.file.type || undefined });
      if (up.error) throw new Error('The file could not be uploaded. Check that your mentor account is approved and try again.');
      const { error } = await table().insert({
        mentor_id: user.id, title: d.title, description: d.description || null, industry: d.industry, scenario: d.scenario,
        file_path: path, file_name: d.file.name.slice(0, 180), file_size: d.file.size, file_kind: fileKindOf(d.file.name), is_published: d.publish,
      });
      if (error) {
        await supabase.storage.from(BUCKET).remove([path]);
        throw new Error(/row-level security/i.test(error.message) ? "You've reached your plan's document limit, or your account is not approved yet." : 'The document could not be saved. Please try again.');
      }
    },
    onSuccess: refresh,
  });

  const setPublished = useMutation({
    mutationFn: async ({ id, publish }: { id: string; publish: boolean }) => {
      const { error } = await table().update({ is_published: publish }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  const remove = useMutation({
    mutationFn: async (doc: MentorDocument) => {
      const { error } = await table().delete().eq('id', doc.id);
      if (error) throw error;
      await supabase.storage.from(BUCKET).remove([doc.file_path]);
    },
    onSuccess: refresh,
  });

  return { create, setPublished, remove };
}
