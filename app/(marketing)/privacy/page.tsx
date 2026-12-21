import type { Metadata } from "next";
import Link from "next/link";
import { LegalDocumentView, type LegalArticleSection } from "@/components/marketing/LegalDocumentView";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Notice",
  description: `How ${siteConfig.companyName} handles enquiry details, uploaded reference photos, saved 3D room designs, and technical telemetry under the Nigeria Data Protection Act 2023 and international standards.`,
  path: "/privacy",
});

const PRIVACY_SECTIONS: readonly LegalArticleSection[] = [
  {
    id: "01",
    title: "Information We Collect",
    blocks: [
      {
        kind: "list",
        lead: "Information you provide directly.",
        intro: "When you request a design consultation, share a room brief, or submit an enquiry on our Site, we may collect:",
        items: [
          { text: "Full name and preferred form of address" },
          { text: "Email address and telephone or WhatsApp number" },
          { text: "Project location in Abuja or elsewhere, room category, and design brief notes" },
          { text: "Your saved 3D room scene configuration, chosen finishes, and room dimensions" },
          {
            text: "Reference inspiration images, floor plans, or room photographs you attach to the Contact form or bespoke AI designer (stripped of embedded camera EXIF/GPS coordinates upon upload)",
          },
        ],
      },
      {
        kind: "p",
        text: "We collect these details directly from you in order to prepare spatial concepts, answer your studio enquiry, and coordinate site visits or consultations.",
      },
      {
        kind: "p",
        lead: "Information saved locally in your browser.",
        text: "Saved 3D room designs, custom material selections, appearance preference (Light Ivory or Dark Burgundy), and My Design drawer items stay stored on your own device via browser storage until you choose to delete them or attach them to a consultation brief.",
      },
      {
        kind: "p",
        lead: "Technical information processed automatically.",
        text: "When you browse the Site, standard network diagnostics — such as approximate region, browser viewport class, referrer, timestamps, and WebGL capability tier (full 3D, reduced 3D, or panorama) — may be processed transiently to serve the appropriate visual experience and protect endpoints against automated abuse.",
      },
    ],
  },
  {
    id: "02",
    title: "How We Use Your Information",
    blocks: [
      {
        kind: "list",
        intro: "We process personal and spatial information strictly for legitimate studio operations and the services you request:",
        items: [
          {
            lead: "Design consultations & briefs.",
            text: "Reviewing your 3D room layout, material preferences, and reference photos to schedule your studio or on-site consultation.",
          },
          {
            lead: "Interactive 3D & AI styling assistance.",
            text: "Interpreting room prompts or reference imagery inside the visualiser to generate proportional spatial layouts without retaining uploaded images for model training.",
          },
          {
            lead: "Client communication.",
            text: "Sending consultation confirmations and responding via email or WhatsApp when you ask us to reach out.",
          },
          {
            lead: "Security & service integrity.",
            text: "Preventing spam, scripted form submissions, and service overload through edge verification and rate limiting.",
          },
        ],
      },
    ],
  },
  {
    id: "03",
    title: "How We Share Your Information",
    blocks: [
      {
        kind: "p",
        text: "We do not sell, rent, or trade your personal information to data brokers or advertising networks. We share data only where required to deliver our design studio service:",
      },
      {
        kind: "p",
        lead: "Cloud infrastructure & edge hosting.",
        text: "The Site runs on modern cloud hosting and storage providers (such as Cloudflare Workers, D1, R2, and Turnstile verification) that process request metadata and securely store submitted enquiry records.",
      },
      {
        kind: "p",
        lead: "Transactional email delivery.",
        text: "When you submit a consultation form or request a summary by email, message payloads are dispatched through our email delivery provider (Resend) strictly to deliver your requested communication.",
      },
      {
        kind: "p",
        lead: "Specialist artisans & fabrication partners.",
        text: "If you commission a bespoke interior project, relevant non-sensitive room dimensions, finishes, and scheduling details may be shared with vetted joiners, upholsterers, or contractors strictly as needed to execute your agreed brief.",
      },
      {
        kind: "p",
        lead: "Legal and regulatory compliance.",
        text: "We may disclose information where required by applicable Nigerian law or lawful regulatory order, or to protect the safety, rights, and property of the studio and our clients.",
      },
    ],
  },
  {
    id: "04",
    title: "Data Retention",
    blocks: [
      {
        kind: "p",
        text: "We retain consultation briefs, associated 3D DesignState snapshots, and correspondence for only as long as reasonably necessary to respond to your enquiry, honour active design commissions, and meet statutory accounting or legal record-keeping obligations.",
      },
      {
        kind: "p",
        text: "Shareable design links contain only spatial scene data (dimensions, furniture slots, finish identifiers) and carry no personal names, emails, or telephone numbers. Designs saved locally in your browser can be deleted by you at any time inside the My Designs view.",
      },
    ],
  },
  {
    id: "05",
    title: "Your Rights & Choices",
    blocks: [
      {
        kind: "p",
        text: "Depending on your jurisdiction — whether in Nigeria, across the diaspora, or visiting from abroad — you hold clear rights over your personal data.",
      },
      {
        kind: "list",
        lead: "Nigeria Data Protection Act 2023 (NDPA) & EEA/UK GDPR.",
        intro: "If you are in Nigeria, the European Economic Area, or the United Kingdom, you have the right to:",
        items: [
          { text: "Request access to and confirmation of the personal information we hold about you" },
          { text: "Request rectification of inaccurate or incomplete project or contact records" },
          { text: "Request erasure (deletion) of your consultation brief where no lawful retention ground applies" },
          { text: "Object to or request restriction of specific forms of processing" },
          { text: "Request a structured, portable copy of your submitted data" },
          { text: "Withdraw consent at any time where processing relies on consent" },
          { text: "Lodge a complaint with the Nigeria Data Protection Commission (NDPC) or your local supervisory authority" },
        ],
      },
      {
        kind: "list",
        lead: "California residents (CCPA/CPRA).",
        intro: "You have the right to know what categories of personal information we collect, request deletion or correction, opt out of any 'sale' or 'sharing' (note: we do not sell personal information), and exercise privacy rights without discrimination.",
        items: [
          { text: "Disclosure of collected categories and sources upon verified request" },
          { text: "Correction or erasure of retained personal records" },
        ],
      },
      {
        kind: "p",
        lead: "How to exercise your rights.",
        text: "Please reach out via our Contact page or write to [PLACEHOLDER: studio privacy email] with your request. We may confirm your identity before releasing or removing records.",
      },
    ],
  },
  {
    id: "06",
    title: "Data Security",
    blocks: [
      {
        kind: "p",
        text: "We apply sensible technical and organisational safeguards across our systems: encrypted TLS transport, strict server-only storage for API credentials, Turnstile bot verification and rate limiting on public submission endpoints, and strict input validation on every saved scene.",
      },
      {
        kind: "p",
        text: "At the same time, no transmission across public networks or digital storage system can be guaranteed to be 100% impervious, and you share project files at your considered discretion.",
      },
    ],
  },
  {
    id: "07",
    title: "International Data Transfers",
    blocks: [
      {
        kind: "p",
        text: "Because our studio serves clients both in Abuja and across the Nigerian diaspora in the United Kingdom, Europe, North America, and elsewhere, cloud infrastructure routing your session may operate across borders. Where personal information moves outside Nigeria or the EEA/UK, transfers rely on recognised contractual safeguards and security controls.",
      },
    ],
  },
  {
    id: "08",
    title: "Children’s Privacy",
    blocks: [
      {
        kind: "p",
        text: "Our architectural visualiser and bespoke consultation services are intended for adults commissioning residential or commercial interiors. We do not knowingly collect personal information from individuals under 18 years of age.",
      },
    ],
  },
  {
    id: "09",
    title: "Changes to This Policy",
    blocks: [
      {
        kind: "p",
        text: "As our studio platform grows — including new room typologies or optional client project portals — we may refine this Privacy Notice. Any material updates will appear on this page with a revised update date above.",
      },
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalDocumentView
      eyebrow="Policies"
      updatedLabel="Last Updated 21 December 2026"
      title="Privacy Policy"
      intro={[
        `This Privacy Policy explains how ${siteConfig.companyName} (“the Studio”, “we”) collects, uses, protects, and deletes information when you explore our digital showroom, compose rooms inside the 3D visualiser, or request an interior design consultation.`,
        "We handle client enquiries in alignment with the Nigeria Data Protection Act 2023 (NDPA) and international privacy principles for diaspora clients across the UK, Europe, and North America.",
      ]}
      sections={PRIVACY_SECTIONS}
      footerNote={
        <span>
          Questions about client privacy or data deletion? Visit{" "}
          <Link href="/contact" className="underline underline-offset-4">
            Contact
          </Link>{" "}
          or review our{" "}
          <Link href="/terms" className="underline underline-offset-4">
            Terms of Service
          </Link>
          .
        </span>
      }
    />
  );
}
