import React, { useState } from 'react';
import { User, Building2, ArrowRight } from 'lucide-react';

interface ClientTypeSelectorProps {
  onSelect: (type: 'individual' | 'legal') => void;
}

function ClientTypeSelector({ onSelect }: ClientTypeSelectorProps) {
  const [selected, setSelected] = useState<'individual' | 'legal' | null>(null);

  const types = [
    {
      id: 'individual',
      icon: <User className="w-12 h-12" />,
      title: 'Частное лицо',
      desc: 'Быстрый заказ без регистрации',
      color: 'from-blue-500 to-blue-600'
    },
    {
      id: 'legal',
      icon: <Building2 className="w-12 h-12" />,
      title: 'Юридическое лицо',
      desc: 'Для компаний с ИНН',
      color: 'from-purple-500 to-purple-600'
    }
  ];

  return (
    <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/20 max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold text-white text-center mb-6">
        Кто вы?
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {types.map((type) => (
          <div
            key={type.id}
            onClick={() => {
              setSelected(type.id as any);
              setTimeout(() => onSelect(type.id as any), 300);
            }}
            className={`cursor-pointer rounded-2xl p-6 text-center transition-all duration-300 ${
              selected === type.id
                ? `bg-gradient-to-r ${type.color} text-white scale-105 shadow-2xl`
                : 'bg-white/5 hover:bg-white/20 border border-white/10'
            }`}
          >
            <div className={`${selected === type.id ? 'text-white' : 'text-white/70'}`}>
              {type.icon}
            </div>
            <h3 className="text-xl font-bold mt-3">{type.title}</h3>
            <p className="text-sm mt-1 opacity-80">{type.desc}</p>
            {selected === type.id && (
              <div className="mt-3 flex justify-center">
                <ArrowRight className="w-6 h-6 animate-pulse" />
              </div>
            )}
          </div>
        ))}
      </div>

      <p className="text-center text-white/40 text-sm mt-4">
        Для юридических лиц требуется регистрация
      </p>
    </div>
  );
}

export default ClientTypeSelector;