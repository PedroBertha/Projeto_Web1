import { useCallback, useEffect, useMemo, useState } from 'react'
import { ApiError } from '../../api/client'
import * as api from '../../api/projects'
import type {
  BoardColumn,
  ColumnStatus,
  ProjectDetail,
  ProjectPermission,
  Task,
  TaskFields,
} from '../../api/projects'

export type Order = Record<string, string[]>

const byPosition = (a: { position: string }, b: { position: string }) =>
  a.position < b.position ? -1 : a.position > b.position ? 1 : 0

function buildOrder(columns: BoardColumn[], tasks: Task[]): Order {
  const order: Order = Object.fromEntries(columns.map((c) => [c.id, []]))

  for (const task of [...tasks].sort(byPosition))
    order[task.columnId]?.push(task.id)

  return order
}

const message = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Ocorreu um erro inesperado.'

// Estado do quadro: projeto, colunas, tarefas e a ordem dos cartões em cada
// coluna. As ações atualizam a tela na hora e desfazem se a API recusar.
export function useBoard(projectId: string) {
  const [project, setProject] = useState<ProjectDetail | null>(null)
  const [columns, setColumns] = useState<BoardColumn[]>([])
  const [tasks, setTasks] = useState<Record<string, Task>>({})
  const [order, setOrder] = useState<Order>({})
  const [loadError, setLoadError] = useState<{
    status: number
    message: string
  } | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const [p, c, t] = await Promise.all([
        api.getProject(projectId),
        api.listColumns(projectId),
        api.listTasks(projectId),
      ])
      setProject(p.project)
      setColumns(c.columns)
      setTasks(Object.fromEntries(t.tasks.map((task) => [task.id, task])))
      setOrder(buildOrder(c.columns, t.tasks))
      setLoadError(null)
    } catch (error) {
      setLoadError({
        status: error instanceof ApiError ? error.status : 0,
        message: message(error),
      })
    }
  }, [projectId])

  useEffect(() => {
    setProject(null)
    void load()
  }, [load])

  const can = useCallback(
    (permission: ProjectPermission) =>
      project?.myPermissions.includes(permission) ?? false,
    [project],
  )

  // Roda a chamada; se falhar, mostra o erro e recarrega o estado do servidor.
  const attempt = useCallback(
    async <T>(call: () => Promise<T>): Promise<T | undefined> => {
      try {
        return await call()
      } catch (error) {
        setActionError(message(error))
        await load()
        return undefined
      }
    },
    [load],
  )

  const putTask = (task: Task) =>
    setTasks((prev) => ({ ...prev, [task.id]: task }))

  const actions = useMemo(() => {
    // Grava a nova ordem já aplicada na tela (arrastar e soltar).
    async function commitMove(taskId: string, next: Order) {
      const columnId = Object.keys(next).find((id) =>
        next[id]!.includes(taskId),
      )

      if (!columnId) return

      const list = next[columnId]!
      const after = list[list.indexOf(taskId) - 1] ?? null
      setOrder(next)
      const result = await attempt(() =>
        api.moveTask(projectId, taskId, columnId, after),
      )

      if (result) putTask(result.task)
    }

    const boardActions = {
      commitMove,

      async moveToColumn(taskId: string, columnId: string) {
        const next: Order = {}

        for (const [id, list] of Object.entries(order))
          next[id] = list.filter((t) => t !== taskId)

        next[columnId] = [...(next[columnId] ?? []), taskId]
        await commitMove(taskId, next)
      },

      async createTask(columnId: string, title: string) {
        const result = await attempt(() =>
          api.createTask(projectId, { columnId, title }),
        )

        if (!result) return

        putTask(result.task)
        setOrder((prev) => ({
          ...prev,
          [columnId]: [...(prev[columnId] ?? []), result.task.id],
        }))
      },

      async updateTask(taskId: string, fields: Partial<TaskFields>) {
        const result = await attempt(() =>
          api.updateTask(projectId, taskId, fields),
        )

        if (result) putTask(result.task)

        return result !== undefined
      },

      async deleteTask(taskId: string) {
        const ok = await attempt(() =>
          api.deleteTask(projectId, taskId).then(() => true),
        )

        if (!ok) return

        setOrder((prev) =>
          Object.fromEntries(
            Object.entries(prev).map(([id, list]) => [
              id,
              list.filter((t) => t !== taskId),
            ]),
          ),
        )
        setTasks((prev) => {
          const { [taskId]: _removed, ...rest } = prev
          return rest
        })
      },

      async createColumn(name: string, status: ColumnStatus) {
        const result = await attempt(() =>
          api.createColumn(projectId, { name, status }),
        )

        if (!result) return

        setColumns((prev) => [...prev, result.column])
        setOrder((prev) => ({ ...prev, [result.column.id]: [] }))
      },

      async updateColumn(
        columnId: string,
        fields: Partial<{ name: string; status: ColumnStatus }>,
      ) {
        setColumns((prev) =>
          prev.map((c) => (c.id === columnId ? { ...c, ...fields } : c)),
        )
        const result = await attempt(() =>
          api.updateColumn(projectId, columnId, fields),
        )

        // Mudar o tipo da coluna conclui ou reabre as tarefas: recarrega.
        if (result && fields.status) await load()
      },

      // Põe a coluna na posição `target` (índice na lista atual).
      async moveColumnTo(columnId: string, target: number) {
        const index = columns.findIndex((c) => c.id === columnId)

        if (index < 0 || target < 0 || target >= columns.length) return

        if (index === target) return

        const next = [...columns]
        const [moved] = next.splice(index, 1)
        next.splice(target, 0, moved!)
        setColumns(next)
        const after = next[target - 1]?.id ?? null
        const result = await attempt(() =>
          api.moveColumn(projectId, columnId, after),
        )

        if (result) {
          setColumns((prev) =>
            prev.map((c) => (c.id === columnId ? result.column : c)),
          )
        }
      },

      async shiftColumn(columnId: string, direction: -1 | 1) {
        const index = columns.findIndex((c) => c.id === columnId)
        await boardActions.moveColumnTo(columnId, index + direction)
      },

      async deleteColumn(columnId: string, moveTo?: string) {
        const ok = await attempt(() =>
          api.deleteColumn(projectId, columnId, moveTo).then(() => true),
        )

        if (ok) await load()
      },
    }

    return boardActions
  }, [attempt, columns, load, order, projectId])

  return {
    project,
    columns,
    tasks,
    order,
    setOrder,
    loadError,
    actionError,
    clearActionError: () => setActionError(null),
    can,
    reload: load,
    ...actions,
  }
}

export type Board = ReturnType<typeof useBoard>
