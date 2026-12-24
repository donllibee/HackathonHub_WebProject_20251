import Input from './Input.jsx';
import Button from './Button.jsx';
import { ManagementIcon } from './AdminManagementUI.jsx';

export function SearchInput({ className = '', ...props }) {
  return <span className="hh-search">
    <ManagementIcon name="search" />
    <Input {...props} className={`mt-0 pl-10 ${className}`} />
  </span>;
}

export function ResetButton({ children = 'Đặt lại', ...props }) {
  return <Button {...props} variant="secondary"><ManagementIcon name="reset" />{children}</Button>;
}

export function DropdownIcon({ expanded = false }) {
  return <svg aria-hidden="true" className={`h-4 w-4 shrink-0 ${expanded ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6" /></svg>;
}
