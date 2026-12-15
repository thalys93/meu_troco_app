
import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Receipt, User, LogOut, Coins, BarChart3, Settings, CreditCard, CalendarRange } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarMenu } from './ui/sidebar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { Separator } from '@radix-ui/react-select';
import { useTheme } from 'next-themes';
import { useUser } from '@/hooks/use-user';
import AvatarTrigger from './AvatarTrigger';
import { BankIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

const AppSidebar = () => {
  const [open, setOpen] = React.useState(false);
  const { theme } = useTheme();
  const { user, handleLogout } = useUser();
  const { t } = useTranslation()

  const navigation = [
    { name: t('sidebar.home'), href: '/dashboard', icon: Home },
    { name: t('sidebar.transactions'), href: "/dashboard/transactions", icon: BankIcon },
    { name: t('sidebar.bills'), href: '/dashboard/contas', icon: Receipt },
    { name: t('sidebar.wallets'), href: '/dashboard/wallets', icon: CreditCard },
    { name: t('sidebar.reports'), href: '/dashboard/relatorios', icon: BarChart3 },
    { name: t('sidebar.annual'), href: '/dashboard/visao-anual', icon: CalendarRange },
    { name: t('sidebar.settings'), href: '/dashboard/settings', icon: Settings },
  ];

  return (
    <Sidebar variant='floating'>
      <div className={cn("flex flex-col h-full", theme == "dark" && "bg-gradient-to-br from-primary/15 via-zinc-900/50 to-zinc-950/70 rounded")}>
        <SidebarHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 px-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Coins className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="font-bold text-sm">{t('brand.name')}</span>
            </div>
          </div>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarMenu>
              {navigation.map((item) => (
                <NavLink
                  key={item.name}
                  to={item.href}
                  className={({ isActive }) =>
                    cn(
                      "group flex items-center space-x-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-secondary hover:text-secondary-foreground",
                      isActive
                        ? "bg-secondary text-secondary-foreground"
                        : "text-muted-foreground",
                      (item.name === 'Premium' || item.name === 'Pagamentos') && "text-primary hover:bg-primary/10"
                    )
                  }
                >
                  <item.icon className={cn("h-4 w-4", (item.name === 'Premium' || item.name === 'Pagamentos') && "text-primary")} />
                  <span>{item.name}</span>
                </NavLink>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter>
          <DropdownMenu modal={false} open={open} onOpenChange={setOpen}>
            <DropdownMenuTrigger>
              <AvatarTrigger open={open} user={user} canChange={false} />
            </DropdownMenuTrigger>

            <DropdownMenuContent className='flex flex-1 flex-col w-52'>
              <NavLink
                to="/dashboard/profile"
                className=" group w-full hover:bg-secondary hover:text-secondary-foregroundflex items-center space-x-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground"
              >
                <DropdownMenuItem className='flex items-center gap-2'>
                  <User className="h-4 w-4 group-hover:text-secondary-foreground transition-all" />
                  <span className='group-hover:text-secondary-foreground transition-all'>{t('sidebar.profile')}</span>
                </DropdownMenuItem>
              </NavLink>
              <NavLink
                to="/dashboard/settings"
                className=" group w-full hover:bg-secondary hover:text-secondary-foregroundflex items-center space-x-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground"
              >
                <DropdownMenuItem className='flex items-center gap-2'>
                  <Settings className="h-4 w-4 group-hover:text-secondary-foreground transition-all" />
                  <span className='group-hover:text-secondary-foreground transition-all'>{t('sidebar.settings')}</span>
                </DropdownMenuItem>
              </NavLink>

              <Separator className="h-[1px] bg-muted mx-2" />

              <NavLink
                to="/"
                className=" group w-full hover:bg-secondary hover:text-secondary-foregroundflex items-center space-x-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground"
                onClick={handleLogout}
              >

                <DropdownMenuItem className='flex items-center gap-2'>
                  <LogOut className="h-4 w-4 group-hover:text-secondary-foreground transition-all" />
                  <span className='group-hover:text-secondary-foreground transition-all'>{t('sidebar.logout')}</span>
                </DropdownMenuItem>
              </NavLink>

            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarFooter>
      </div>
    </Sidebar >
  );
};

export default AppSidebar;
