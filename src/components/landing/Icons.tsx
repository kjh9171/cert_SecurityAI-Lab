// src/components/landing/Icons.tsx
"use client"; // ensures icons are rendered client-side (lucide-react needs it)
import { Shield, Server, Download, Terminal, Upload, Bot, FileText, DollarSign, Zap, Bell, Mail, Clock, ExternalLink, Youtube, ChevronDown } from 'lucide-react';

export const icons = {
  server: <Server className="w-5 h-5 text-slate-400" />, // note: using Server component from lucide-react (exists?)
  download: <Download className="w-5 h-5 text-slate-400" />, // similarly
  terminal: <Terminal className="w-5 h-5 text-slate-400" />, 
  upload: <Upload className="w-5 h-5 text-slate-400" />, 
  ai: <Bot className="w-5 h-5 text-slate-400" />, 
  report: <FileText className="w-5 h-5 text-slate-400" />, 
  cost: <DollarSign className="w-5 h-5 text-amber-400" />, 
  zap: <Zap className="w-5 h-5 text-cyan-400" />, 
  shield: <Shield className="w-5 h-5 text-emerald-400" />, 
  bell: <Bell className="w-4 h-4 text-slate-400" />, 
  mail: <Mail className="w-3.5 h-3.5 text-slate-500" />, 
  clock: <Clock className="w-3.5 h-3.5 text-slate-500" />, 
  external: <ExternalLink className="w-4 h-4" />, 
  youtube: <Youtube className="w-4 h-4" />, 
  chevronDown: <ChevronDown className="w-4 h-4 transition-transform duration-200" />, 
};

export type IconKey = keyof typeof icons;
