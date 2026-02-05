import React, { useState, useCallback } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

const SafeAsyncWrapper = ({ 
    children, 
    fallback = null, 
    errorMessage = "Something went wrong",
    showRetry = true 
}) => {
    const [error, setError] = useState(null);
    const [isRetrying, setIsRetrying] = useState(false);

    const handleError = useCallback((error) => {
        console.error('Async operation failed:', error);
        setError(error);
        setIsRetrying(false);
    }, []);

    const retry = useCallback(async () => {
        setIsRetrying(true);
        setError(null);
        
        // Give a small delay for better UX
        setTimeout(() => {
            setIsRetrying(false);
        }, 1000);
    }, []);

    if (error && !isRetrying) {
        return (
            <div className="flex flex-col items-center justify-center p-6 text-center">
                <AlertCircle className="w-8 h-8 text-red-500 mb-2" />
                <p className="text-gray-600 mb-4">{errorMessage}</p>
                {showRetry && (
                    <Button onClick={retry} variant="outline" size="sm">
                        Try Again
                    </Button>
                )}
            </div>
        );
    }

    if (isRetrying) {
        return (
            <div className="flex items-center justify-center p-6">
                <Loader2 className="w-6 h-6 animate-spin mr-2" />
                <span className="text-gray-600">Retrying...</span>
            </div>
        );
    }

    return (
        <>
            {React.cloneElement(children, { onError: handleError })}
        </>
    );
};

export default SafeAsyncWrapper;