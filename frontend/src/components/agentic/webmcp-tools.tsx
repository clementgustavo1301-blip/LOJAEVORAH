'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { WebMcpModelContext, WebMcpToolDefinition } from '@/types/webmcp';

const ALLOWED_CATEGORIES = new Set([
  'correntes',
  'aneis',
  'pulseiras',
  'pingentes',
  'cordoes',
  'brincos',
]);

const ALLOWED_FINISHES = new Set(['silver', 'gold', 'black', 'bicolor']);

export function WebMcpTools() {
  const router = useRouter();

  useEffect(() => {
    const modelContext: WebMcpModelContext | undefined =
      (typeof document !== 'undefined' && document.modelContext) ||
      (typeof navigator !== 'undefined' && navigator.modelContext) ||
      undefined;

    if (!modelContext || typeof modelContext.registerTool !== 'function') {
      return;
    }

    const tools: WebMcpToolDefinition[] = [
      {
        name: 'search_evorah_catalog',
        description:
          'Busca e filtra joias em Aço Cirúrgico 316L e Prata 925 no catálogo da EVORAH EXPERIENCE por termo, categoria ou acabamento.',
        inputSchema: {
          type: 'object',
          properties: {
            search: {
              type: 'string',
              description:
                'Palavra-chave da joia (ex.: corrente grumet, anel sinete, pulseira, prata 925).',
            },
            category: {
              type: 'string',
              enum: ['correntes', 'aneis', 'pulseiras', 'pingentes', 'cordoes', 'brincos'],
              description: 'Categoria de joias EVORAH.',
            },
            finish: {
              type: 'string',
              enum: ['silver', 'gold', 'black', 'bicolor'],
              description: 'Acabamento metálico desejado (silver, gold, black ou bicolor).',
            },
          },
          additionalProperties: false,
        },
        execute: async (input) => {
          const params = new URLSearchParams();
          const search = typeof input.search === 'string' ? input.search.trim() : '';
          const category = typeof input.category === 'string' ? input.category.trim().toLowerCase() : '';
          const finish = typeof input.finish === 'string' ? input.finish.trim().toLowerCase() : '';

          if (search) params.set('search', search);
          if (ALLOWED_CATEGORIES.has(category)) params.set('category', category);
          if (ALLOWED_FINISHES.has(finish)) params.set('finish', finish);

          const query = params.toString();
          const targetUrl = query ? `/produtos?${query}` : '/produtos';
          router.push(targetUrl);

          return {
            navigatedTo: targetUrl,
            filters: {
              search: search || null,
              category: ALLOWED_CATEGORIES.has(category) ? category : null,
              finish: ALLOWED_FINISHES.has(finish) ? finish : null,
            },
          };
        },
      },
      {
        name: 'open_evorah_kit_builder',
        description:
          'Abre a página Monte seu Kit EVORAH para combinar de 2 a 5 joias com desconto progressivo automático de até 10% OFF.',
        inputSchema: {
          type: 'object',
          properties: {},
          additionalProperties: false,
        },
        execute: async () => {
          router.push('/monte-seu-kit');
          return {
            navigatedTo: '/monte-seu-kit',
            maxDiscountPercent: 10,
          };
        },
      },
      {
        name: 'get_evorah_store_policies',
        description:
          'Retorna as políticas oficiais da EVORAH EXPERIENCE: frete grátis, 5% OFF no PIX, parcelamento, garantia vitalícia 316L e trocas.',
        inputSchema: {
          type: 'object',
          properties: {},
          additionalProperties: false,
        },
        execute: async () => ({
          brand: 'EVORAH EXPERIENCE',
          shipping: 'Frete grátis segurado para todo o Brasil em todas as compras.',
          pixDiscountPercent: 5,
          maxInstallmentsNoInterest: 6,
          kitMaxDiscountPercent: 10,
          warranty:
            'Garantia Vitalícia contra oxidação, escurecimento e descascamento em Aço Cirúrgico 316L.',
          returns:
            '7 dias corridos pelo Art. 49 do CDC e primeira troca gratuita em até 30 dias corridos.',
          links: {
            catalog: '/produtos',
            kitBuilder: '/monte-seu-kit',
            warranty: '/garantia',
            returns: '/trocas-e-devolucoes',
          },
        }),
      },
    ];

    const registeredNames: string[] = [];
    for (const tool of tools) {
      try {
        void Promise.resolve(modelContext.registerTool(tool)).catch(() => {});
        registeredNames.push(tool.name);
      } catch {
        // Ignora silenciosamente caso o navegador rejeite a assinatura experimental
      }
    }

    return () => {
      if (typeof modelContext.unregisterTool !== 'function') return;
      for (const name of registeredNames) {
        try {
          void Promise.resolve(modelContext.unregisterTool(name)).catch(() => {});
        } catch {
          // Ignora silenciosamente
        }
      }
    };
  }, [router]);

  return null;
}
