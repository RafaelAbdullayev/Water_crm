import { ArrowLeft, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

function BackClose({ dark = false, compact = false }: { dark?: boolean; compact?: boolean }) {
  const navigate = useNavigate();
  const textColor = dark ? 'text-white/70 hover:text-white' : 'text-gray-500 hover:text-gray-800';

  return (
    <div className={`flex items-center gap-3 ${compact ? '' : 'justify-between mb-4'}`}>
      <button
        type="button"
        onClick={() => navigate(-1)}
        className={`flex items-center gap-1 min-h-[44px] px-2 -ml-2 rounded-xl text-sm font-medium active:scale-95 transition ${textColor}`}
      >
        <ArrowLeft className="w-5 h-5" />
        Назад
      </button>
      <button
        type="button"
        onClick={() => navigate('/')}
        aria-label="Закрыть"
        className={`flex items-center justify-center w-11 h-11 shrink-0 rounded-full active:scale-95 transition ${dark ? 'text-white/70 hover:text-white hover:bg-white/10' : 'text-gray-400 hover:text-gray-700 hover:bg-gray-100'}`}
      >
        <X className="w-6 h-6" />
      </button>
    </div>
  );
}

export default BackClose;

