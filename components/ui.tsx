import React from 'react';

// Card Component - Updated to match the white rounded card style
export const Card: React.FC<{ children: React.ReactNode; className?: string; title?: string }> = ({ children, className = '', title }) => (
  <div className={`flex flex-col gap-0 rounded-lg bg-card-light dark:bg-card-dark overflow-hidden ${className}`}>
    {title && (
       <h3 className="text-text-primary-light dark:text-text-primary-dark px-4 pb-2 pt-4 text-xl font-bold leading-tight tracking-tight">
        {title}
      </h3>
    )}
    <div className={title ? '' : 'p-4'}>
      {children}
    </div>
  </div>
);

// Button Component - Updated to match the new design specs
export const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'icon' }> = ({ 
  children, 
  variant = 'primary', 
  className = '', 
  ...props 
}) => {
  const baseStyle = "flex items-center justify-center overflow-hidden transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none";
  
  const variants = {
    primary: "w-full h-14 rounded-lg bg-primary text-white shadow-lg text-lg font-bold leading-normal",
    ghost: "w-full px-4 py-3 text-primary text-base font-medium leading-normal hover:bg-zinc-100 dark:hover:bg-zinc-800",
    icon: "size-8 shrink-0 rounded-full text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
  };

  return (
    <button className={`${baseStyle} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};

// Input Component - Updated to the gray background style
export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({ className = '', ...props }) => (
  <input 
    className={`flex-1 w-full h-10 px-3 text-base bg-zinc-100 dark:bg-zinc-800 rounded-lg border-none focus:ring-2 focus:ring-primary text-text-primary-light dark:text-text-primary-dark placeholder:text-text-secondary-light dark:placeholder:text-text-secondary-dark ${className}`}
    {...props}
  />
);

export const LoadingSpinner: React.FC = () => (
  <div className="flex justify-center p-4">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
  </div>
);

export const Icon: React.FC<{ name: string; className?: string }> = ({ name, className = '' }) => (
    <span className={`material-symbols-outlined ${className}`}>{name}</span>
);
