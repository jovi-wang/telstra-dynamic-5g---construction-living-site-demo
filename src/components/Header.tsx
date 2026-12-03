import { AppScreen } from '../types/simulation';

interface HeaderProps {
  activeScreen: AppScreen;
  onNavigate: (screen: AppScreen) => void;
}

export function Header({ activeScreen, onNavigate }: HeaderProps) {
  const navItems: { id: AppScreen; label: string }[] = [
    { id: 'coverage', label: 'Coverage Map' },
    { id: 'demo', label: 'Living Site' },
    { id: 'about', label: 'About' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2D9C9] bg-[#FFFFFF]">
      <div className="mx-auto flex w-full max-w-[1780px] items-center justify-between gap-4 px-4 py-3 sm:px-6 sm:py-3.5 md:gap-8 lg:px-8">
        {/* Brand Logo: Telstra Dynamic 5G 5G-Slice Tower Image + Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('demo')}
          className="flex items-center gap-3 text-left whitespace-nowrap shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064D2]"
        >
          <img
            src="/assets/telstra-dynamic5g-logo.jpg"
            alt="Telstra Dynamic 5G Logo"
            referrerPolicy="no-referrer"
            className="h-11 w-11 rounded-lg object-cover border border-[#C8522E]/35 shadow-xs shrink-0 bg-[#F25B43]"
          />
          <span className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0D2853] whitespace-nowrap shrink-0">
            Telstra <span className="text-[#C8522E]">Dynamic 5G</span>
          </span>
        </button>

        {/* Primary Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6"
        >
          {navItems.map((item) => {
            const isActive = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative px-4 py-2 text-base lg:text-[17px] font-medium whitespace-nowrap shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064D2] ${
                  isActive
                    ? 'bg-[#0D2853] text-white font-semibold shadow-xs'
                    : 'text-[#3D3730] hover:bg-[#F6F1E7] hover:text-[#0D2853]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Mobile navigation strip (compact, <= 15% mobile viewport cap) */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center justify-around border-t border-[#EAE2D3] bg-[#FAF7F2] px-3 py-1.5"
      >
        {navItems.map((item) => {
          const isActive = activeScreen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 rounded-full transition-colors ${
                isActive
                  ? 'text-white bg-[#0D2853]'
                  : 'text-[#4A433B] hover:text-[#0D2853]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
