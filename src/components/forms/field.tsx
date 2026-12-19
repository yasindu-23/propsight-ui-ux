import { input, label as labelCls } from "@/lib/ui";

type FieldProps = React.InputHTMLAttributes<HTMLInputElement> & { label: string; name: string; error?: string; hint?: React.ReactNode };

export function Field({ label, name, error, hint, ...rest }: FieldProps) {
  const errId = `${name}-error`;
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor={name} className={labelCls}>
          {label}
        </label>
        {hint}
      </div>
      <input id={name} name={name} className={input} aria-invalid={error ? true : undefined} aria-describedby={error ? errId : undefined} {...rest} />
      {error ? (
        <p id={errId} className="mt-1 text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function Spinner() {
  return <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none" />;
}
