import {useState} from 'react';
import {AlertTriangle, CalendarCheck, Settings} from 'lucide-react';
import {ActivePage} from '../types';

const LOGO_URL =
  'https://amoqdnddxbfclqivvhiy.supabase.co/storage/v1/object/public/Youni/app/2384672/425238389833803758.jpeg';

interface SidebarProps {
  activePage: ActivePage;
  onSelectPage: (page: ActivePage) => void;
  flaggedCount: number;
}

export function Sidebar({activePage, onSelectPage, flaggedCount}: SidebarProps) {
  const [logoError, setLogoError] = useState(false);

  const navItems: Array<{
    id: ActivePage;
    label: string;
    icon: typeof CalendarCheck;
    count?: number;
  }> = [
    {
      id: 'workshops',
      label: 'Workshops',
      icon: CalendarCheck,
    },
    {
      id: 'unjustified',
      label: '3+ Unjustified',
      icon: AlertTriangle,
      count: flaggedCount,
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
    },
  ];

  return (
    <aside className="w-64 shrink-0 h-full flex flex-col border-r border-[#C24172]/18 bg-white">
      <div className="px-4 py-4 border-b border-[#C24172]/15 shrink-0">
        <div className="flex items-center gap-3.5">
          {!logoError ? (
            <img
              src={LOGO_URL}
              alt="Kino Theatro logo"
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              className="w-14 h-14 rounded-[2px] object-cover border border-[#C24172]/25 shrink-0 bg-[#FCEAF0]"
            />
          ) : (
            <div className="w-14 h-14 rounded-[2px] bg-[#C24172] flex items-center justify-center shrink-0">
              <span className="text-sm font-bold tracking-tight text-white">
                KT
              </span>
            </div>
          )}
          <div className="min-w-0">
            <div className="text-sm font-bold leading-snug text-[#4A152C] tracking-tight">
              Rihab Management System
            </div>
            <div className="text-xs font-semibold text-[#C24172] mt-0.5">
              Kino Theatro
            </div>
          </div>
        </div>
      </div>

      <nav className="p-3 flex flex-col gap-1 shrink-0" aria-label="Primary Navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPage(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-[2px] text-sm font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-[#C24172] text-white'
                  : 'text-[#4A152C] hover:bg-[#FCEAF0]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-white' : 'text-[#C24172]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && item.count > 0 && (
                <span
                  className={`font-mono text-xs tabular-nums font-semibold px-1.5 py-0.5 rounded-[2px] ${
                    isActive
                      ? 'bg-white text-[#C24172]'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Open space reserved for future sidebar pages */}
      <div className="flex-1" />
    </aside>
  );
}
