interface PageHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export const PageHeader = ({ title, description, action }: PageHeaderProps) => (
  <div className="flex items-start justify-between gap-4">
    <div className="min-w-0">
      <h1 className="text-2xl font-bold break-words">{title}</h1>
      {description && (
        <p className="text-xs text-muted-foreground">{description}</p>
      )}
    </div>
    {action}
  </div>
);
