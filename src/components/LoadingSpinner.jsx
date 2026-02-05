import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const LoadingSpinner = ({ 
    size = 'default', 
    className = '', 
    text = null,
    centered = false 
}) => {
    const sizeClasses = {
        sm: 'w-4 h-4',
        default: 'w-6 h-6',
        lg: 'w-8 h-8',
        xl: 'w-12 h-12'
    };

    const containerClasses = cn(
        'flex items-center',
        centered && 'justify-center min-h-[200px]',
        text && 'gap-2',
        className
    );

    return (
        <div className={containerClasses}>
            <Loader2 className={cn('animate-spin', sizeClasses[size])} />
            {text && <span className="text-sm text-gray-600">{text}</span>}
        </div>
    );
};

export default LoadingSpinner;