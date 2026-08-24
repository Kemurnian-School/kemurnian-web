import { useEffect, useRef, useState } from 'react'
import { Link, router } from '@inertiajs/react'
import { RiBookOpenLine, RiCheckboxCircleLine, RiEditLine, RiDeleteBinLine } from '@remixicon/react'
import ConfirmationModal from '@AdminComponents/ConfirmationModal'

interface Kurikulum {
  id: number
  title: string
  body: string
  order: number
  created_at: string
}

export default function KurikulumList({ initialKurikulums }: { initialKurikulums: Kurikulum[] }) {
  const [kurikulums, setKurikulums] = useState<Kurikulum[]>(initialKurikulums)
  const [itemToDelete, setItemToDelete] = useState<Kurikulum | null>(null)
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [dragTargetIdx, setDragTargetIdx] = useState<number | null>(null)
  const [dragPos, setDragPos] = useState({ x: 0, y: 0 })
  const dragStartPos = useRef({ x: 0, y: 0 })
  const itemRefs = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    function handleMouseMove(e: MouseEvent) {
      if (dragIdx === null) return

      setDragPos({ x: e.clientX, y: e.clientY })

      let targetIdx = dragIdx
      for (let i = 0; i < itemRefs.current.length; i++) {
        const ref = itemRefs.current[i]
        if (!ref) continue

        const rect = ref.getBoundingClientRect()
        if (e.clientY < rect.top + rect.height / 2) {
          targetIdx = i
          break
        }
        if (i === itemRefs.current.length - 1) targetIdx = i + 1
      }
      setDragTargetIdx(targetIdx)
    }

    function handleMouseUp() {
      if (dragIdx === null) return

      const targetIdx = dragTargetIdx ?? dragIdx
      if (targetIdx !== dragIdx) {
        setKurikulums(current => {
          const reordered = [...current]
          const [draggedItem] = reordered.splice(dragIdx, 1)
          const insertionIdx = targetIdx > dragIdx ? targetIdx - 1 : targetIdx
          reordered.splice(insertionIdx, 0, draggedItem)
          return reordered
        })
      }

      setDragIdx(null)
      setDragTargetIdx(null)
      document.body.style.userSelect = ''
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
      document.body.style.userSelect = ''
    }
  }, [dragIdx, dragTargetIdx])

  function handleMouseDown(e: React.MouseEvent, index: number) {
    if ((e.target as HTMLElement).closest('button, a')) return

    e.preventDefault()
    const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect()
    dragStartPos.current = { x: e.clientX - rect.left, y: e.clientY - rect.top }
    setDragIdx(index)
    setDragPos({ x: e.clientX, y: e.clientY })
    document.body.style.userSelect = 'none'
  }

  function handleConfirmDelete() {
    if (!itemToDelete) return
    router.delete(`/admin/kurikulum/${itemToDelete.id}`, {
      onSuccess: () => {
        setKurikulums(prev => prev.filter(k => k.id !== itemToDelete!.id))
        setItemToDelete(null)
      }
    })
  }

  function stripHtml(html?: string | null) {
    if (!html) return ''
    return html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim()
  }

  function handleSaveOrder() {
    router.post('/admin/kurikulum/reorder', {
      order: kurikulums.map(item => item.id),
    })
  }

  const DragDots = () => (
    <div className="flex flex-col gap-1 mr-2">
      {[0, 1, 2].map(i => <div key={i} className="w-1 h-1 bg-gray-400 rounded-full" />)}
    </div>
  )

  return (
    <div>
      {kurikulums.length === 0 ? (
        <div className="flex flex-col items-center justify-center">
          <RiBookOpenLine size={58} color="grey" />
          <h3 className="text-lg font-medium text-gray-500 mb-2">No curriculum yet</h3>
        </div>
      ) : (
        <div className="flex flex-col space-y-4">
          {kurikulums.map((item, idx) => (
            <div key={item.id}>
              {dragIdx !== null && dragTargetIdx === idx && (
                <div className="h-1 rounded-full bg-green-500/70 mb-3" />
              )}
              <div
                ref={el => { itemRefs.current[idx] = el }}
                onMouseDown={e => handleMouseDown(e, idx)}
                className={`flex flex-col md:flex-row md:items-center justify-between items-start bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow duration-200 cursor-grab active:cursor-grabbing ${dragIdx !== null && kurikulums[dragIdx]?.id === item.id ? 'opacity-50' : ''}`}
              >
                <div className="flex items-center w-full md:w-auto md:flex-1 mb-4 md:mb-0">
                  <div className="flex-shrink-0"><DragDots /></div>
                  <div className="flex-1 pointer-events-none">
                    <p className="text-sm text-gray-500">Order: {idx + 1}</p>
                    <h3 className="text-lg font-semibold text-gray-900 truncate pr-2 mb-2">
                      {item.title}
                    </h3>
                    <p className="text-gray-600 text-sm leading-relaxed">
                      {stripHtml(item.body).substring(0, 100)}{stripHtml(item.body).length > 100 ? '...' : ''}
                    </p>
                  </div>
                </div>

                <article className="flex flex-col justify-end text-white gap-2">
                  <div className="flex flex-row gap-2">
                    <Link
                      href={`/admin/kurikulum/edit/${item.id}`}
                      onClick={e => e.stopPropagation()}
                      className="px-3 py-2 bg-blue-700 hover:bg-blue-800 active:bg-blue-900 flex justify-end items-center gap-1 rounded-full"
                    >
                      <RiEditLine size={17} />
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={e => { e.stopPropagation(); setItemToDelete(item) }}
                      onMouseDown={e => e.stopPropagation()}
                      className="px-3 py-2 bg-red-700 hover:bg-red-800 active:bg-red-900 flex justify-center items-center gap-1 rounded-full cursor-pointer"
                    >
                      <RiDeleteBinLine size={18} />
                      Delete
                    </button>
                  </div>

                  <span className="text-sm text-gray-700 text-end mr-1">
                    {new Date(item.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                </article>
              </div>
            </div>
          ))}
          {dragIdx !== null && dragTargetIdx === kurikulums.length && (
            <div className="h-1 rounded-full bg-green-500/70 mt-3" />
          )}
        </div>
      )}

      {dragIdx !== null && (
        <div
          className="fixed pointer-events-none z-50"
          style={{
            left: dragPos.x - dragStartPos.current.x,
            top: dragPos.y - dragStartPos.current.y,
            width: itemRefs.current[dragIdx]?.offsetWidth,
          }}
        >
          <div className="flex items-center bg-white rounded-lg shadow-2xl p-6">
            <div className="flex-shrink-0"><DragDots /></div>
            <div className="flex-1">
              <p className="text-sm text-gray-500">Order: {dragIdx + 1}</p>
              <h3 className="text-lg font-semibold text-gray-900">{kurikulums[dragIdx].title}</h3>
            </div>
          </div>
        </div>
      )}

      {kurikulums.length > 0 && (
        <button
          type="button"
          onClick={handleSaveOrder}
          className="mt-6 px-4 py-2 bg-green-600 text-white rounded-full hover:bg-green-700 transition-colors flex items-center gap-2 cursor-pointer"
        >
          <RiCheckboxCircleLine size={20} />
          Save Order
        </button>
      )}

      {itemToDelete && (
        <ConfirmationModal
          item={{ title: itemToDelete.title }}
          onConfirm={handleConfirmDelete}
          onCancel={() => setItemToDelete(null)}
        />
      )}
    </div>
  )
}
