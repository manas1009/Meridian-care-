import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Archivo, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import { getActiveUser } from "@/lib/session";
import { Rail } from "@/components/Rail";
import { unreadCount } from "@/lib/queries";
import "./globals.css";

const display = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const sans = Archivo({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const mono = JetBrains_Mono({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Meridian Care — Telemedicine Platform",
    template: "%s · Meridian Care",
  },
  description:
    "Remote consultations, prescriptions, patient monitoring and secure messaging. A Django-style telemedicine platform rendered as a clinical chart.",
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getActiveUser();
  const unread = await unreadCount(user.userId);

  return (
    <html lang="en">
      <body
        className={`${display.variable} ${sans.variable} ${mono.variable} antialiased`}
      >
        <Rail role={user.role} name={user.fullName} unread={unread} />
        <div className="lg:pl-[88px]">
          {children}
          <footer className="mt-24 border-t border-rule bg-paper">
            <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-10 md:grid-cols-4 md:px-10">
              <div>
                <div className="microlabel text-ink">MERIDIAN CARE</div>
                <p className="mt-3 max-w-[34ch] text-[13px] leading-relaxed text-graphite">
                  Remote consultation, prescription and monitoring platform.
                  Built on the Django + MySQL task specification, PY-HC-005.
                </p>
              </div>
              <div>
                <div className="microlabel text-graphite">PLATFORM</div>
                <ul className="mt-3 space-y-1.5 text-[13px] text-ink">
                  <li>Video consultations</li>
                  <li>Online appointments</li>
                  <li>Prescription management</li>
                  <li>Patient monitoring</li>
                </ul>
              </div>
              <div>
                <div className="microlabel text-graphite">COMPLIANCE</div>
                <ul className="mt-3 space-y-1.5 text-[13px] text-ink">
                  <li>HIPAA-aligned messaging</li>
                  <li>AES-256 at rest</li>
                  <li>Immutable audit trail</li>
                  <li>Role-based access</li>
                </ul>
              </div>
              <div>
                <div className="microlabel text-graphite">STATUS</div>
                <ul className="mt-3 space-y-1.5 font-mono text-[12px] text-graphite tnum">
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 bg-mint-deep" /> API · OPERATIONAL
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 bg-mint-deep" /> DB · POSTGRES
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 bg-signal blip" /> WEBRTC · 14 ROOMS
                  </li>
                </ul>
              </div>
            </div>
            <div className="border-t border-rule px-5 py-4 pb-16 md:px-10 lg:pb-4">
              <p className="microlabel text-graphite-soft">
                © 2026 MERIDIAN CARE · TELEHEALTH SERVICES · NOT FOR EMERGENCY USE —
                CALL YOUR LOCAL EMERGENCY NUMBER
              </p>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
