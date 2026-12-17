'use client';

import React from 'react';
import Link from 'next/link';
import { Mail, Phone, MapPin } from 'lucide-react';
import { InstagramIcon } from './Icons';

export default function Footer() {
  return (
    <footer className="bg-[#1A1714] text-[#D8D0C5] pt-20 pb-12 border-t border-[#2E2924]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 pb-14 border-b border-[#2E2924]">
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="inline-block">
              <span className="font-bodoni text-3xl font-bold tracking-[0.22em] text-[#FAF7F2] block leading-none uppercase">
                MAVENA
              </span>
              <span className="text-[9px] uppercase tracking-[0.3em] text-[#C49E65] mt-1.5 block font-semibold">
                Luxury Digital Wedding Atelier
              </span>
            </Link>
            <p className="text-[#9E9488] text-xs sm:text-sm leading-relaxed max-w-sm">
              Atelier undangan pernikahan digital dengan kurasi tipografi klasik, amplop personal tamu, musik pengiring, dan sistem RSVP terintegrasi.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-[#FAF7F2] text-[11px] uppercase tracking-[0.2em] font-semibold mb-5">
              Navigasi
            </h4>
            <ul className="space-y-3 text-xs">
              <li>
                <Link href="/" className="hover:text-[#C49E65] transition-colors">
                  Beranda
                </Link>
              </li>
              <li>
                <Link href="/templates" className="hover:text-[#C49E65] transition-colors">
                  Koleksi Template
                </Link>
              </li>
              <li>
                <Link href="/#features" className="hover:text-[#C49E65] transition-colors">
                  Keunggulan Atelier
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-[#C49E65] transition-colors">
                  Alur Pembuatan
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-[#C49E65] transition-colors">
                  Dashboard Pengantin
                </Link>
              </li>
            </ul>
          </div>

          {/* Categories */}
          <div>
            <h4 className="text-[#FAF7F2] text-[11px] uppercase tracking-[0.2em] font-semibold mb-5">
              Edisi Desain
            </h4>
            <ul className="space-y-3 text-xs">
              <li>
                <Link href="/templates?category=modern-minimalist" className="hover:text-[#C49E65] transition-colors">
                  Modern &amp; Editorial
                </Link>
              </li>
              <li>
                <Link href="/templates?category=floral-botanical" className="hover:text-[#C49E65] transition-colors">
                  Floral &amp; Botanical
                </Link>
              </li>
              <li>
                <Link href="/templates?category=traditional-heritage" className="hover:text-[#C49E65] transition-colors">
                  Traditional Heritage
                </Link>
              </li>
              <li>
                <Link href="/templates?category=dark-celestial" className="hover:text-[#C49E65] transition-colors">
                  Dark Celestial
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Support */}
          <div>
            <h4 className="text-[#FAF7F2] text-[11px] uppercase tracking-[0.2em] font-semibold mb-5">
              Concierge
            </h4>
            <ul className="space-y-3 text-xs text-[#9E9488]">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-3.5 h-3.5 text-[#C49E65] shrink-0 mt-0.5" />
                <span>Jakarta &amp; Semarang, Indonesia</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-3.5 h-3.5 text-[#C49E65] shrink-0" />
                <span>concierge@mavena.id</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-3.5 h-3.5 text-[#C49E65] shrink-0" />
                <span>+62 812-3456-7890</span>
              </li>
              <li className="flex items-center gap-2.5">
                <InstagramIcon className="w-3.5 h-3.5 text-[#C49E65] shrink-0" />
                <span>@mavena.atelier</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-[11px] text-[#7D756B] gap-4">
          <p>© 2026 MAVENA Digital Wedding Atelier. Seluruh Hak Cipta Dilindungi.</p>
          <div className="flex items-center gap-6">
            <span>Kebijakan Privasi</span>
            <span>Syarat &amp; Ketentuan</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
