// src/components/landing/Footer.tsx
"use client";

export default function Footer() {
  return (
    <footer className="bg-[#0A1628] text-slate-400 py-6 text-center">
      <div className="max-w-7xl mx-auto px-4">
        <p className="text-sm">© {new Date().getFullYear()} CERT SecurityAI Lab. All rights reserved.</p>
        <div className="mt-2 space-x-4 text-xs">
          <a href="/privacy" className="hover:underline">Privacy Policy</a>
          <a href="/terms" className="hover:underline">Terms of Service</a>
          <a href="/contact" className="hover:underline">Contact</a>
        </div>
      </div>
    </footer>
  );
}
