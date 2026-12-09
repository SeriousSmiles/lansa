import { supabase } from "@/integrations/supabase/client";
import { SwipeContext } from "./swipeService";
import { orderSectors } from '@/components/common/certSealModel';

export interface DiscoveryProfile {
  user_id: string;
  name: string;
  title: string;
  about_text?: string;
  profile_image?: string;
  skills: string[];
  cover_color?: string;
  highlight_color?: string;
  professional_goal?: string;
  biggest_challenge?: string;
  location?: string;
  isCertified?: boolean;
  /** Passed certification exams, shown as stacked seals on cards. */
  certSectors?: string[];
  experiences?: Array<{
    title: string;
    subtitle: string;
    description: string;
    period: string;
  }>;
  education?: Array<{
    title: string;
    description: string;
    period: string;
  }>;
  languages?: string[];
  achievements?: Array<{
    type: string;
    title: string;
    description: string;
    isFeatured: boolean;
  }>;
}

export interface DiscoveryFilters {
  location?: string;
  skills?: string[];
  experienceLevel?: string;
  availability?: string;
}

export const discoveryService = {
  async getDiscoveryProfiles(
    userId: string, 
    context: SwipeContext, 
    filters: DiscoveryFilters = {},
    limit: number = 10,
    certifiedOnly: boolean = false,
    strictErrors: boolean = false
  ): Promise<DiscoveryProfile[]> {
    try {
      // One database search does the certified + verified check, the "already decided" exclusion,
      // the blank-name check, the skill filter and the limit, and returns each person's passed exams.
      const { data, error } = await supabase.rpc('discover_candidates', {
        p_context: context,
        p_skills: filters.skills?.length ? filters.skills : null,
        p_limit: limit,
        p_certified_only: certifiedOnly,
      });
      if (error) throw error;
      const publicProfiles = (data || []).filter(profile => profile.user_id !== userId);
      if (!publicProfiles.length) return [];
      {
        const discoveryProfiles: DiscoveryProfile[] = publicProfiles
          .map(profile => ({
            user_id: profile.user_id,
            name: profile.name || 'Professional',
            title: profile.title || 'Seeking Opportunities',
            about_text: profile.about_text,
            profile_image: profile.profile_image,
            skills: Array.isArray(profile.skills) 
              ? profile.skills.map((skill: any) => 
                  typeof skill === 'string' ? skill : skill?.name || skill
                )
              : [],
            cover_color: profile.cover_color,
            highlight_color: profile.highlight_color || '#FF6B4A',
            professional_goal: profile.professional_goal,
            biggest_challenge: profile.biggest_challenge,
            location: profile.location,
            isCertified: !!profile.is_certified,
            certSectors: profile.is_certified ? orderSectors(profile.cert_sectors || []) : [],
            experiences: Array.isArray(profile.experiences)
              ? profile.experiences
                  .slice(0, strictErrors ? undefined : 3)
                  .map((exp: any) => ({
                    title: exp.title || '',
                    subtitle: exp.company || '',
                    description: exp.description || '',
                    period: `${exp.startYear || ''} - ${exp.endYear || 'Present'}`
                  }))
              : [],
            education: Array.isArray(profile.education)
              ? profile.education
                  .map((edu: any) => ({
                    title: edu.title || '',
                    description: edu.description || '',
                    period: `${edu.startYear || ''} - ${edu.endYear || 'Present'}`
                  }))
              : [],
            languages: Array.isArray(profile.languages)
              ? profile.languages.map((l: any) => (typeof l === 'string' ? l : l?.name)).filter(Boolean)
              : [],
            achievements: Array.isArray(profile.achievements) 
              ? profile.achievements
                  .filter((a: any) => a.is_featured)
                  .slice(0, 3)
                  .map((a: any) => ({
                    type: a.type,
                    title: a.title,
                    description: a.description,
                    isFeatured: a.is_featured,
                  }))
              : []
          }));

        return discoveryProfiles;
      }

      return [];
    } catch (error) {
      console.error('Error fetching discovery profiles:', error);
      if (strictErrors) throw error;
      return [];
    }
  },

  async getJobListings(_userId: string, _filters: DiscoveryFilters = {}, _limit: number = 10) {
    try {
      const mockJobs: never[] = [];
      return mockJobs;
    } catch (error) {
      console.error('Error fetching job listings:', error);
      return [];
    }
  }
};
