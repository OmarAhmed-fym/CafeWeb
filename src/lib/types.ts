export type Names = { nameEn: string; nameAr: string };
export type Option = Names & { id: number; price: number };
export type Group = Names & { id: number; required: boolean; multiple: boolean; options: Option[] };
export type Item = Names & {
  id: number; categoryId: number; descriptionEn: string; descriptionAr: string;
  price: number; imageUrl: string; soldOut: boolean; icon: string; groups: Group[];
};
export type Category = Names & { id: number; sort: number; icon: string; items: Item[] };
export type Line = Names & { id: number; optionsEn: string; optionsAr: string; unitPrice: number; quantity: number };
export type Order = {
  id: number; tableNumber: number; status: string; paymentMethod: string; paymentStatus: string;
  total: number; notes: string; cancelReason: string | null; createdAt: string; items: Line[];
};
