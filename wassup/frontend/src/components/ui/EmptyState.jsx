export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center p-8 max-w-sm mx-auto">
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-[#4361EE]/10 text-[#4361EE] flex items-center justify-center mb-4">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <h3 className="text-base font-semibold text-[#101828] dark:text-white">
        {title}
      </h3>
      {description && (
        <p className="mt-1.5 text-sm text-[#667085] dark:text-[#98A2B3] leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
