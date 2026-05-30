export interface Category {
  id: string
  name: string
  color: string
  icon: string
  keywords: string[]
}

export type CreateCategoryData = Omit<Category, 'id'>
export type UpdateCategoryData = Partial<CreateCategoryData>
