type UserMenuProps = {
  userEmail: string | null;
};

export function UserMenu({ userEmail }: UserMenuProps) {
  const label = userEmail ?? "已登录用户";
  const initial = label.slice(0, 1).toUpperCase();

  return (
    <details className="user-menu">
      <summary className="user-menu-button" aria-label="用户菜单" title={label}>
        {initial}
      </summary>
      <div className="user-menu__content">
        <p>{label}</p>
        <form action="/auth/logout" method="post">
          <button className="ui-menu__item ui-menu__item--danger" type="submit">
            退出登录
          </button>
        </form>
      </div>
    </details>
  );
}
