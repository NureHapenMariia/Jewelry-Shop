export const STATUS_LABELS: Record<string, string> = {
  new: 'Нове', in_progress: 'В роботі', confirmed: 'Підтверджене',
  rejected: 'Відхилене', completed: 'Виконане', cancelled: 'Скасоване'
};
export const UNIT_LABELS: Record<string, string> = {
  in_stock: 'В наявності', reserved: 'Зарезервовано', sold: 'Продано'
};
export const GRADIENTS = [
  'linear-gradient(135deg,#a8643a,#e3c07d)', 'linear-gradient(135deg,#d3ae6e,#6b4a2e)',
  'linear-gradient(135deg,#7a5238,#e8c98a)', 'linear-gradient(135deg,#c28a4a,#f0d9a8)'
];

export const errMsg = (e: any) => e?.error?.message || 'Помилка зʼєднання із сервером';