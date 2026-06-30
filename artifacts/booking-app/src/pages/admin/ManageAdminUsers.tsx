import ManageUsers from "./ManageUsers";

export default function ManageAdminUsers() {
  return <ManageUsers roleLock="super_admin" titleKey="admin_manage_admin_users" />;
}
