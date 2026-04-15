import { memo } from 'react';

export const LoansListEmpty = memo(() => (
  <div className="border-2 border-dashed border-gray-200 bg-white p-16 text-center">
    <div className="mx-auto mb-4 p-4 bg-gray-50 w-fit">
      <svg 
        xmlns="http://www.w3.org/2000/svg" 
        width="32" 
        height="32" 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        strokeWidth="1.5" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
        className="text-gray-400"
      >
        <circle cx="11" cy="11" r="8"/>
        <path d="m21 21-4.3-4.3"/>
      </svg>
    </div>
    <div className="space-y-2">
      <h3 className="font-semibold text-xl text-gray-900">Aucun dossier trouvé</h3>
      <p className="text-gray-500 max-w-md mx-auto">
        Nous n'avons trouvé aucun dossier correspondant à vos critères de recherche.
      </p>
    </div>
  </div>
));

LoansListEmpty.displayName = 'LoansListEmpty';
