import { supabase } from '../lib/supabase';
import { executeOptimizedQuery } from '../utils/errorHandling';
import { logger } from '../utils/logger';

/**
 * Base service class providing common functionality for all services
 * Includes standardized error handling, caching, and query optimization
 */
export abstract class BaseService {
  protected readonly serviceName: string;
  private cache = new Map<string, { data: any; timestamp: number }>();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  constructor(serviceName: string) {
    this.serviceName = serviceName;
  }

  /**
   * Execute optimized query with standardized error handling
   */
  protected async executeQuery<T>(
    operation: string,
    queryFn: () => Promise<T>,
    options: {
      useCache?: boolean;
      cacheKey?: string;
      retries?: number;
    } = {}
  ): Promise<T> {
    const { useCache = false, cacheKey, retries = 3 } = options;

    // Check cache if enabled
    if (useCache && cacheKey) {
      const cached = this.getFromCache(cacheKey);
      if (cached) {
        logger.debug(`Cache hit for ${this.serviceName}.${operation}`, { cacheKey });
        return cached;
      }
    }

    try {
      const result = await executeOptimizedQuery(
        queryFn,
        `${this.serviceName}.${operation}`,
        retries
      );

      // Cache result if enabled
      if (useCache && cacheKey && result) {
        this.setCache(cacheKey, result);
      }

      logger.info(`${this.serviceName}.${operation} completed successfully`);
      return result;
    } catch (error) {
      logger.error(`${this.serviceName}.${operation} failed`, { error });
      throw error;
    }
  }

  /**
   * Execute Supabase query with standardized error handling
   */
  protected async executeSupabaseQuery<T>(
    operation: string,
    queryBuilder: any,
    options: {
      useCache?: boolean;
      cacheKey?: string;
      retries?: number;
    } = {}
  ): Promise<T> {
    return this.executeQuery(
      operation,
      async () => {
        const { data, error } = await queryBuilder;
        if (error) throw error;
        return data;
      },
      options
    );
  }

  /**
   * Get current user with error handling
   */
  protected async getCurrentUser() {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) {
      logger.error(`${this.serviceName}: Failed to get current user`, { error });
      throw error;
    }
    if (!user) {
      const authError = new Error('User not authenticated');
      logger.warn(`${this.serviceName}: User not authenticated`);
      throw authError;
    }
    return user;
  }

  /**
   * Validate required parameters
   */
  protected validateRequired(params: Record<string, any>, operation: string): void {
    const missing = Object.entries(params)
      .filter(([_, value]) => value === undefined || value === null)
      .map(([key]) => key);

    if (missing.length > 0) {
      const error = new Error(`Missing required parameters for ${operation}: ${missing.join(', ')}`);
      logger.error(`${this.serviceName}.${operation}: Validation failed`, { missing });
      throw error;
    }
  }

  /**
   * Cache management methods
   */
  private getFromCache(key: string): any | null {
    const cached = this.cache.get(key);
    if (!cached) return null;

    const isExpired = Date.now() - cached.timestamp > this.CACHE_TTL;
    if (isExpired) {
      this.cache.delete(key);
      return null;
    }

    return cached.data;
  }

  private setCache(key: string, data: any): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }

  /**
   * Clear cache for this service
   */
  protected clearCache(): void {
    this.cache.clear();
    logger.debug(`${this.serviceName}: Cache cleared`);
  }

  /**
   * Clear specific cache entry
   */
  protected clearCacheEntry(key: string): void {
    this.cache.delete(key);
    logger.debug(`${this.serviceName}: Cache entry cleared`, { key });
  }

  /**
   * Get cache statistics
   */
  protected getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }
}