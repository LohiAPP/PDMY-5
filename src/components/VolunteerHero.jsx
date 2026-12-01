import HeroTrio from './HeroTrio';

export default function VolunteerHero() {
  return (
    <HeroTrio
      eyebrow="PSSM · Volunteer Registration"
      formBadge="🤝 Volunteer Seva Registration"
      badgeTone="volunteer"
      subtitle="Join our volunteer team at Patriji Dhyana Maha Yagam V. Choose your department, region, and Full Event or Custom availability dates below."
      ctaHref="#volunteer-form"
      ctaLabel="+ Register as Volunteer"
      pills={['Registration & Help Desk', 'ID Card Desk', 'Full Event or Custom Dates']}
      leftTitle="PDMY5"
      leftSubtitle="Patriji Dhyana Maha Yagam V"
      rightTitle="Volunteer Desk"
      rightSubtitle="Registration & Help Desk"
    />
  );
}
