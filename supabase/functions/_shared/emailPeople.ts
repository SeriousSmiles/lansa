// Who an email is to and about. Employers are shown by company name, because their personal
// profile name is often blank; nothing here may ever produce an empty name.

export interface PersonRaw {
  userId: string;
  userType?: string | null;
  profileName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  title?: string | null;
  profileImage?: string | null;
  email?: string | null;
  orgName?: string | null;
  orgLogo?: string | null;
  orgIndustry?: string | null;
  businessName?: string | null;
}

export interface EmailPerson {
  userId: string;
  userType: string | null;
  isEmployer: boolean;
  /** Word after "Hi": a first name, the company, or "there". Never blank. */
  greeting: string;
  /** How others see them: company for employers, own name for members. Null when nothing is known. */
  displayName: string | null;
  personName: string | null;
  company: string | null;
  subtitle: string | null;
  image: string | null;
  email: string | null;
}

/** Collapses whitespace; a name of only spaces becomes null. */
export const cleanName = (s?: string | null): string | null => {
  const t = (s ?? '').replace(/\s+/g, ' ').trim();
  return t || null;
};

const https = (u?: string | null) => (/^https:\/\//i.test(u || '') ? u! : null);

export function describePerson(raw: PersonRaw): EmailPerson {
  const isEmployer = raw.userType === 'employer';
  const personName = cleanName(raw.profileName) || cleanName(`${raw.firstName ?? ''} ${raw.lastName ?? ''}`);
  const company = cleanName(raw.orgName) || cleanName(raw.businessName);
  const displayName = isEmployer ? company || personName : personName || company;
  const first = personName && personName !== company ? personName.split(' ')[0] : null;
  return {
    userId: raw.userId,
    userType: raw.userType ?? null,
    isEmployer,
    greeting: first || personName || company || 'there',
    displayName,
    personName,
    company,
    subtitle: isEmployer
      ? cleanName(raw.orgIndustry) || (personName && company && personName !== company ? `${personName}, hiring on Lansa` : 'Hiring on Lansa')
      : cleanName(raw.title),
    image: isEmployer ? https(raw.orgLogo) || https(raw.profileImage) : https(raw.profileImage),
    email: cleanName(raw.email),
  };
}

/** Reads everything needed about these accounts in one batch (service-role client). */
// deno-lint-ignore no-explicit-any
export async function loadPeople(supabase: any, ids: Array<string | null | undefined>): Promise<Map<string, EmailPerson>> {
  const userIds = [...new Set(ids.filter((x): x is string => typeof x === 'string' && /^[0-9a-f-]{36}$/i.test(x)))];
  const out = new Map<string, EmailPerson>();
  if (!userIds.length) return out;
  const [profiles, answers, memberships, businesses] = await Promise.all([
    supabase.from('user_profiles').select('user_id, name, first_name, last_name, title, profile_image, email').in('user_id', userIds),
    supabase.from('user_answers').select('user_id, user_type').in('user_id', userIds),
    supabase.from('organization_memberships').select('user_id, created_at, organizations(name, logo_url, industry)').in('user_id', userIds).eq('is_active', true).order('created_at', { ascending: true }),
    supabase.from('business_profiles').select('user_id, company_name').in('user_id', userIds),
  ]);
  if (profiles.error) throw profiles.error;
  if (answers.error) throw answers.error;
  for (const id of userIds) {
    // deno-lint-ignore no-explicit-any
    const pr = profiles.data?.find((r: any) => r.user_id === id);
    // deno-lint-ignore no-explicit-any
    const org = memberships.data?.find((r: any) => r.user_id === id && r.organizations?.name)?.organizations;
    out.set(id, describePerson({
      userId: id,
      // deno-lint-ignore no-explicit-any
      userType: answers.data?.find((r: any) => r.user_id === id)?.user_type ?? null,
      profileName: pr?.name, firstName: pr?.first_name, lastName: pr?.last_name, title: pr?.title,
      profileImage: pr?.profile_image, email: pr?.email,
      orgName: org?.name, orgLogo: org?.logo_url, orgIndustry: org?.industry,
      // deno-lint-ignore no-explicit-any
      businessName: businesses.data?.find((r: any) => r.user_id === id)?.company_name,
    }));
  }
  return out;
}
