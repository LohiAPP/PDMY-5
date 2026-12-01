import HeroTrio from './HeroTrio';

export default function Hero() {
  return (
    <HeroTrio
      eyebrow="PSSM · Lost & Reprint ID Cards"
      formBadge="🪪 ID Card Loss & Reprint Desk"
      badgeTone="idcard"
      subtitle="Submit your Lost or Reprint ID card request below. Select your State and District, enter your card details, and choose Reprint or Loss."
      ctaHref="#report"
      ctaLabel="+ Submit ID Card Request"
      pills={['Loss & Reprint', 'State → District Synced', 'ID Card Support']}
      leftTitle="PDMY5"
      leftSubtitle="Patriji Dhyana Maha Yagam V"
      rightTitle="Kailasapuri"
      rightSubtitle="Maheswara Maha Pyramid"
    />
  );
}
