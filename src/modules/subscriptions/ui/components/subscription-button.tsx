import { cn } from "@/lib/utils";

import { Button, ButtonProps} from "@/components/ui/button";

interface SubscriptionButtonprops {
    onClick: ButtonProps["onClick"];
    isSubscribed: boolean;
    disabled:boolean;
    className?: string;
    size?:ButtonProps["size"];
};

export const SubscriptionButton = ({
    onClick,
    isSubscribed,
    disabled,
    className,
    size
}: SubscriptionButtonprops) => {
    return (
        <Button
            size={size}
            variant={isSubscribed ? "secondary" : "default"}
            className={cn("rounded-full", className)}
            onClick={onClick}
            disabled={disabled}
        >
         {isSubscribed ? "Unsubscribe" : "Subscribe"}   
        </Button>
    );
};