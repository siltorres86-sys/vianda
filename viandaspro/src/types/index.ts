export type AppRole = "admin" | "staff";

export interface Cliente {
  id: string;
  nombre: string;
  telefono: string | null;
  direccion: string | null;
  observaciones: string | null;
  created_at: string;
}

export type EstadoPedido = "pendiente" | "en_preparacion" | "listo" | "entregado" | "cancelado";

export interface Pedido {
  id: string;
  cliente_id: string | null;
  estado: EstadoPedido;
  total: number;
  notas: string | null;
  fecha_entrega: string | null;
  created_at: string;
  clientes?: { nombre: string } | null;
}

export interface PedidoItem {
  id: string;
  pedido_id: string;
  producto_id: string | null;
  nombre_producto: string;
  cantidad: number;
  precio_unitario: number;
}

export interface Producto {
  id: string;
  nombre: string;
  categoria: string;
  precio: number;
  stock_actual: number;
  stock_minimo: number;
  unidad: string;
  activo: boolean;
}

export interface Ingrediente {
  id: string;
  nombre: string;
  cantidad_disponible: number;
  unidad: string;
  stock_minimo: number;
}

export interface PlanVianda {
  id: string;
  cliente_id: string;
  dias_totales: number;
  dias_consumidos: number;
  precio_plan: number;
  monto_pagado: number;
  fecha_inicio: string;
  fecha_fin: string | null;
  activo: boolean;
  clientes?: { nombre: string } | null;
}

export interface UsuarioConRol {
  id: string;
  email: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  roles: AppRole[];
}
