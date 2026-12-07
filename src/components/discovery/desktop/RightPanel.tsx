import type { ReactNode } from 'react';
import type { DiscoveryProfile } from '@/services/discoveryService';
import { CertSeals } from '@/components/common/CertSeals';
import { sealsFor, CERT_SECTOR_LABEL } from '@/components/common/certSealModel';
import { LansaIcon, type LansaIconName } from '@/components/common/LansaIcon';

function Section({ icon, title, children, tone = 'blue' }: { icon: LansaIconName; title: string; children: ReactNode; tone?: string }) {
  return <section className="cd-section" data-tone={tone}>
    <div className="cd-section-heading"><span className="cd-icon"><LansaIcon name={icon} size={20} /></span><h3>{title}</h3></div>
    {children}
  </section>;
}

export function RightPanel({ profile }: { profile: DiscoveryProfile }) {
  const experiences = profile.experiences || [];
  const education = profile.education || [];
  const achievements = profile.achievements || [];
  const seals = sealsFor(profile.isCertified, profile.certSectors);
  const hasBackground = experiences.length + education.length + achievements.length > 0;
  return <div className="cd-evidence" aria-label="Candidate profile details">
    <div className="cd-evidence-title"><p className="cd-eyebrow">Beyond the photo</p><h2>Get to know {profile.name?.split(' ')[0] || 'this professional'}.</h2></div>
    <dl className="cd-facts">
      <div data-tone="blue"><dt>Skills listed</dt><dd>{profile.skills.length}</dd></div>
      <div data-tone="mango"><dt>Experience entries</dt><dd>{experiences.length}</dd></div>
      <div data-tone="lagoon"><dt>Languages listed</dt><dd>{profile.languages?.length || 0}</dd></div>
    </dl>
    {seals.length > 0 && <Section icon="certified" title="Certifications earned" tone="lagoon">
      <div className="cd-certifications">{seals.map(seal => <div key={seal}><CertSeals seals={[seal]} size={30} /><span>{seal === 'general' ? 'LANSA certified' : CERT_SECTOR_LABEL[seal]}<small>{seal === 'general' ? 'Verified certification' : 'Exam passed'}</small></span></div>)}</div>
    </Section>}
    {profile.about_text && <Section icon="profile" title="About"><p className="cd-prose">{profile.about_text}</p></Section>}
    {profile.skills.length > 0 && <Section icon="practice" title="Skills"><ul className="cd-tags">{profile.skills.map((skill, i) => <li key={`${skill}-${i}`}>{skill}</li>)}</ul></Section>}
    {experiences.length > 0 && <Section icon="jobs" title="Experience" tone="mango"><ol className="cd-timeline">{experiences.map((exp, i) => <li key={i}><h4>{exp.title}</h4>{exp.subtitle && <p className="cd-entry-sub">{exp.subtitle}</p>}{exp.period && <small>{exp.period}</small>}{exp.description && <p className="cd-prose">{exp.description}</p>}</li>)}</ol></Section>}
    {education.length > 0 && <Section icon="learn" title="Education" tone="lagoon"><ul className="cd-entries">{education.map((edu, i) => <li key={i}><h4>{edu.title}</h4>{edu.description && <p className="cd-prose">{edu.description}</p>}{edu.period && <small>{edu.period}</small>}</li>)}</ul></Section>}
    {achievements.length > 0 && <Section icon="certified" title="Achievements" tone="coral"><ul className="cd-entries">{achievements.map((item, i) => <li key={i}><h4>{item.title}</h4>{item.description && <p className="cd-prose">{item.description}</p>}</li>)}</ul></Section>}
    {!!profile.languages?.length && <Section icon="connections" title="Languages" tone="lagoon"><ul className="cd-tags">{profile.languages.map((language, i) => <li key={i}>{language}</li>)}</ul></Section>}
    {profile.professional_goal && <Section icon="apply" title="What comes next" tone="coral"><p className="cd-prose">{profile.professional_goal}</p></Section>}
    {profile.biggest_challenge && <Section icon="practice" title="Working towards"><p className="cd-prose">{profile.biggest_challenge}</p></Section>}
    {!hasBackground && <div className="cd-background-note"><LansaIcon name="resume" size={24} /><div><h3>More to discover in a conversation</h3><p>This member has not added experience, education or achievements yet.</p></div></div>}
  </div>;
}
