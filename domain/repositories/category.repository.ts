import type { Category, CreateCategoryData, UpdateCategoryData } from '@/domain/entities/category'

export interface CategoryRepository {
  findAll(): Promise<Category[]>
  findById(id: string): Promise<Category | null>
  create(data: CreateCategoryData): Promise<Category>
  update(id: string, data: UpdateCategoryData): Promise<Category>
  delete(id: string): Promise<void>
  findByKeyword(keyword: string): Promise<Category | null>
}
