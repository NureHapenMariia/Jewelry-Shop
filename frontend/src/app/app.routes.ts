import { Routes } from '@angular/router';
import { roleGuard } from './core/guard';
import { CatalogPage } from './pages/catalog.page';
import { ProductPage } from './pages/product.page';
import { CartPage } from './pages/cart.page';
import { AuthPage } from './pages/auth.page';
import { MyOrdersPage } from './pages/my-orders.page';
import { ManagerPage } from './pages/manager/manager.page';
import { OverviewPage } from './pages/manager/overview.page';
import { StockPage } from './pages/manager/stock.page';
import { JewelryPage } from './pages/manager/jewelry.page';
import { DiscountPage } from './pages/manager/discount.page';
import { OrdersPage } from './pages/manager/orders.page';

export const routes: Routes = [
  { path: '', component: CatalogPage },
  { path: 'jewelry/:articul', component: ProductPage },
  { path: 'cart', component: CartPage },
  { path: 'auth', component: AuthPage },
  { path: 'my-orders', component: MyOrdersPage },
  {
    path: 'manager', component: ManagerPage, canActivate: [roleGuard('manager')],
    children: [
      { path: '', redirectTo: 'overview', pathMatch: 'full' },
      { path: 'overview', component: OverviewPage },
      { path: 'stock', component: StockPage },
      { path: 'jewelry', component: JewelryPage },
      { path: 'discount', component: DiscountPage },
      { path: 'orders', component: OrdersPage },
    ]
  },
  { path: '**', redirectTo: '' }
];