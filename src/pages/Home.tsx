import { Link } from "react-router-dom";
import { Arthean3DScene } from "../components/Arthean3DScene";
import { KineticDomainRotator } from "../components/KineticDomainRotator";
import { audiences, domains, events, professionalExecom, studentExecom, executiveCommittee, mission } from "../data";

const capabilities = [
  { number: "01", label: "Accreditation", title: "IEEE Region 10 Verified Consultant Directory", body: "Curated registry of senior engineering advisors, state utility chiefs, and research deans." },
  { number: "02", label: "Power & Grid", title: "Grid Modernization & High Voltage Diagnostics", body: "Substation automation, harmonic mitigation, and electrical safety standards across Kerala." },
  { number: "03", label: "AI & VLSI", title: "Neuromorphic Chips & Edge AI Hardware", body: "Brain-inspired analog VLSI and semiconductor acceleration with Digital University Kerala." },
  { number: "04", label: "ESG Compliance", title: "MSME Decarbonization & BRSR Reporting", body: "Carbon footprint accounting, clean biogas power, and SEBI sustainability disclosures." },
  { number: "05", label: "Knowledge Series", title: "ConsulTalks & Masterclasses", body: "Regular technical roundtables on engineering ethics, commercial bidding, and patent advisory." },
  { number: "06", label: "Tender Syndicates", title: "Multi-Disciplinary Project Syndicates", body: "Collaborative consortium bidding for large-scale public and private infrastructure RFPs." },
];

function CommitteeCard({ member }: { member: (typeof executiveCommittee)[number] }) {
  return (
    <article className={`committee-card committee-${member.category}`}>
      <div className="committee-card-media">
        {member.image ? (
          <img src={member.image} alt={member.name} className="committee-card-img" />
        ) : (
          <div className="committee-card-placeholder">
            <span>{member.initials}</span>
          </div>
        )}
        <div className="committee-card-overlay">
          <span className="committee-role">{member.role}</span>
        </div>
      </div>
      <div className="committee-card-body">
        <h3>{member.name}</h3>
        <p className="committee-affiliation">{member.affiliation}</p>
        {member.phone && (
          <p className="committee-phone">
            <a href={`tel:${member.phone.replace(/[^0-9+]/g, "")}`}>📞 {member.phone}</a>
          </p>
        )}
        {member.email && (
          <p className="committee-email">
            <a href={`mailto:${member.email}`}>✉️ {member.email}</a>
          </p>
        )}
        <p className="committee-grade">{member.ieeeGrade}</p>
        <div className="committee-domains">
          {member.domains.slice(0, 2).map((domain) => (
            <span key={domain}>{domain}</span>
          ))}
        </div>
      </div>
    </article>
  );
}

export function Home() {
  return (
    <main>
      <section className="hero">
        <div className="hero-motion" aria-hidden="true" />
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">IEEE Kerala Section · Region 10 Affinity Group</p>
            <h1>Connect. Ideate. Innovate.</h1>
            <p className="hero-description">The professional home of independent engineering consultants in Kerala — a living network of practice, counsel, and public service, empowered by technology and driven by excellence.</p>
            <KineticDomainRotator />
            <div className="hero-actions">
              <Link to="/join" className="button button-primary">Join as Consultant →</Link>
              <Link to="/consultants" className="button button-light">Find a Consultant</Link>
            </div>
          </div>
          <div className="hero-panel" aria-label="CNAG identity">
            <Arthean3DScene mode="globe" className="hero-globe-3d" />
            <div className="hero-panel-scrim" aria-hidden="true" />
            <img src={`${import.meta.env.BASE_URL}ieee-logo-white.svg`} alt="IEEE - Advancing Technology for Humanity" className="hero-ieee-logo" />
            <span>Kerala Section</span>
            <strong>Consultants’ Network</strong>
            <small>Region 10 affinity group</small>
          </div>
        </div>
        <div className="wrap hero-stats">
          <div><strong>250+</strong><span>Consultants & Experts</span></div>
          <div><strong>12</strong><span>Domains</span></div>
          <div><strong>100%</strong><span>Peer-Reviewed Advisory</span></div>
          <div><strong>2026–2027</strong><span>Current Active Term</span></div>
        </div>
      </section>
      <section className="signal-strip" aria-label="CNAG highlights">
        <div className="wrap signal-grid">
          <div><strong>Kerala</strong><span>Section platform</span></div>
          <div><strong>12</strong><span>Practice domains listed</span></div>
          <div><strong>2026–2027</strong><span>Published committee term</span></div>
          <div><strong>IEEE</strong><span>Standards and ethics context</span></div>
        </div>
      </section>
      <section className="section"><div className="wrap split"><div><p className="eyebrow">About CNAG Kerala</p><h2>A Kerala Section platform for the consulting profession.</h2></div><div><p className="lede">CNAG-KS brings together certified IEEE members and industry leaders to build a trusted, transparent roster of consultants. We provide independent technical counsel to MSMEs, enterprises, and government stakeholders while nurturing the next generation of engineering advisors.</p><p>Our practitioners deliver rigorous techno-commercial feasibility evaluations, patents reviews, and policy compliance guidance backed by global IEEE standards and ethics.</p><Link to="/about" className="text-link">Read our mission & charter →</Link></div></div></section>
      <section className="section section-tint capabilities-motion-section">
        <div className="wrap">
          <div className="section-heading">
            <p className="eyebrow">Important capabilities & practice highlights</p>
            <h2>Practice rooted in exchange.</h2>
          </div>
        </div>

        <div className="motion-rail-wrapper">
          <div className="motion-rail-track">
            {[...capabilities, ...capabilities].map((item, idx) => (
              <article className="capability motion-card" key={`${item.number}-${idx}`}>
                <span>{item.number} · {item.label}</span>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="section"><div className="wrap split split-event"><div><p className="eyebrow">Featured knowledge</p><h2>{events[0].title}</h2><p className="lede">{events[0].summary}</p><Link to="/events" className="text-link">View activities and events →</Link></div><div className="event-feature"><img src={events[0].image} alt={events[0].title} loading="lazy" /><div><span>{events[0].tag}</span><strong>{events[0].date}</strong></div></div></div></section>
      <section className="section section-tint"><div className="wrap network-layout"><div><p className="eyebrow">The network</p><h2>Three ways into the community.</h2><p className="lede">{mission}</p><Link to="/join" className="text-link">Find your path →</Link></div><div className="path-list">{audiences.map((audience) => <article key={audience.title}><span>{audience.kicker}</span><div><strong>{audience.title}</strong><h3>{audience.badge}</h3><p>{audience.body}</p></div></article>)}</div></div></section>
      <section className="section governance-section"><div className="wrap"><div className="governance-heading"><div><p className="eyebrow">Governance & committee structure</p><h2>Executive Committee 2026–2027</h2></div><Link to="/execom" className="text-link">View full governance charter →</Link></div><div className="committee-group"><div className="committee-group-title"><h3>Professional Executive Committee</h3><span>Core Leadership</span></div><div className="committee-grid">{professionalExecom.map((member) => <CommitteeCard key={member.id} member={member} />)}</div></div><div className="committee-group" style={{ marginTop: "44px" }}><div className="committee-group-title"><h3>Student Executive Committee</h3><span>Coordinators & Web Team</span></div><div className="committee-grid">{studentExecom.map((member) => <CommitteeCard key={member.id} member={member} />)}</div></div></div></section>
      <section className="section domains-section"><div className="wrap domain-row"><div><p className="eyebrow">Practice areas</p><h2>Knowledge across disciplines.</h2></div><div className="domain-list">{domains.map((domain) => <span key={domain}>{domain}</span>)}</div></div></section>
      <section className="cta-band"><div className="wrap cta-content"><div><p className="eyebrow">IEEE Kerala Section · CNAG enrolment</p><h2>Join the IEEE Kerala Consultants Network & Elevate Your Career</h2></div><div><p>Whether you are an established engineering consultant, an IEEE professional expanding into independent advisory, or an organization seeking certified technical counsel, CNAG-KS provides the recognized accreditation and network you need.</p><div className="join-stats"><span><strong>250+</strong> verified experts</span><span><strong>12</strong> practice domains</span><span><strong>1</strong> trusted network</span></div><a href="mailto:ieeekerala@gmail.com" className="button button-light">Enrol as a Consultant →</a><p className="cta-note">Have questions regarding membership or roster inclusion? Write to the Section Secretariat at <a href="mailto:ieeekerala@gmail.com">ieeekerala@gmail.com</a>.</p></div></div></section>
      <section className="section compact-section"><div className="wrap"><p className="eyebrow">Published leadership</p><h2>Guided by practitioners.</h2><div className="leadership-row">{professionalExecom.map((member) => <Link to="/execom" className="leader" key={member.id}>{member.image ? <img src={member.image} alt={member.name} className="leader-avatar-img" /> : <span>{member.initials}</span>}<div><strong>{member.name}</strong><small>{member.role}</small></div></Link>)}</div></div></section>
    </main>
  );
}
