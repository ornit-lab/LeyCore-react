import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { supabase } from '@/lib/supabase'
import { TC_DISTRICTS, TC_QUESTIONS } from '@/data/terracore'
import { ECHO_POINTS } from '@/data/echosfera'

export const useTerraCore = create(
  persist(
    (set, get) => ({
      // === СТАРЫЕ ПОЛЯ (не трогаем) ===
      unlocked: false,
      places: {},
      pp: [],
      quests: 0,
      memos: [],
      echo: 0,
      expanded: [],
      comfort: 5,

      // === ЭХОСФЕРА: НОВЫЕ ПОЛЯ ===
      echoVisitedPoints: [], // массив ID посещённых точек (чтобы не повторялись)
      echoVisits: [], // массив объектов посещений { id, pointId, category, pointName, coordinates, rating, noteText, createdAt, media: [] }
      echoActiveVisit: null, // текущее активное посещение (после "Начать путь")
      echoCollected: { mystic: 0, calm: 0 }, // счётчики для колбы (сколько точек каждой категории)
      echoLastCategory: null, // последняя категория для анимации колбы

      // === СТАРЫЕ МЕТОДЫ ===
      unlock: () => set({ unlocked: true }),
      lock: () => set({ unlocked: false }),
      togglePlace: (d, i) => {
        const places = { ...get().places }
        const arr = Array.isArray(places[d]) ? [...places[d]] : []
        const at = arr.indexOf(i)
        if (at === -1) arr.push(i); else arr.splice(at, 1)
        places[d] = arr
        set({ places })
      },
      toggleDistrict: (id) => {
        const e = get().expanded
        set({ expanded: e.includes(id) ? e.filter((x) => x !== id) : [...e, id] })
      },
      togglePP: (i) => {
        const pp = get().pp
        set({ pp: pp.includes(i) ? pp.filter((x) => x !== i) : [...pp, i] })
      },
      resetPP: () => set({ pp: [] }),
      incQuest: () => set({ quests: Math.min(4, get().quests + 1) }),
      decQuest: () => set({ quests: Math.max(0, get().quests - 1) }),
      setComfort: (n) => set({ comfort: n }),
      addMemo: (m) => set({ memos: [m, ...get().memos].slice(0, 60) }),
      setMemos: (list) => set({ memos: list }),
      removeMemo: (id) => set({ memos: get().memos.filter((m) => m.id !== id) }),
      echoAdd: (delta) => set({ echo: Math.min(30, Math.max(0, get().echo + delta)) }),

      // === ЭХОСФЕРА: НОВЫЕ МЕТОДЫ ===

      // Получить случайную точку из категории (без повторов)
      getRandomEchoPoint: (category) => {
        const state = get()
        const available = ECHO_POINTS.filter(
          (p) => p.category === category && !state.echoVisitedPoints.includes(p.id)
        )
        if (available.length === 0) return null // все точки посещены
        return available[Math.floor(Math.random() * available.length)]
      },

      // Начать путь к точке
      startEchoVisit: (point) => {
        const visit = {
          id: `visit_${Date.now()}`,
          pointId: point.id,
          category: point.category,
          pointName: point.name,
          coordinates: `${point.lat}, ${point.lng}`,
          rating: null,
          noteText: '',
          media: [],
          createdAt: new Date().toISOString(),
        }
        set({
          echoActiveVisit: visit,
          echoLastCategory: point.category,
        })
        return visit
      },

      // Завершить посещение (добавить оценку и заметку)
      completeEchoVisit: (rating, noteText) => {
        const state = get()
        if (!state.echoActiveVisit) return null

        const completedVisit = {
          ...state.echoActiveVisit,
          rating,
          noteText,
        }

        const newVisitedPoints = [...state.echoVisitedPoints, state.echoActiveVisit.pointId]
        const newVisits = [completedVisit, ...state.echoVisits].slice(0, 50)
        const newCollected = {
          ...state.echoCollected,
          [state.echoActiveVisit.category]: state.echoCollected[state.echoActiveVisit.category] + 1,
        }

        set({
          echoActiveVisit: null,
          echoVisitedPoints: newVisitedPoints,
          echoVisits: newVisits,
          echoCollected: newCollected,
        })

        // Сохраняем в Supabase
        saveVisitToSupabase(completedVisit)

        return completedVisit
      },

      // Добавить медиа к посещению
      addEchoMedia: (visitId, mediaItem) => {
        const visits = get().echoVisits.map((v) =>
          v.id === visitId
            ? { ...v, media: [...v.media, mediaItem] }
            : v
        )
        set({ echoVisits: visits })
        updateVisitInSupabase(visitId, { media: visits.find((v) => v.id === visitId)?.media })
      },

      // Обновить посещение
      updateEchoVisit: (visitId, updates) => {
        const visits = get().echoVisits.map((v) =>
          v.id === visitId ? { ...v, ...updates } : v
        )
        set({ echoVisits: visits })
        updateVisitInSupabase(visitId, updates)
      },

      // Удалить посещение
      removeEchoVisit: (visitId) => {
        const visit = get().echoVisits.find((v) => v.id === visitId)
        if (!visit) return

        const visits = get().echoVisits.filter((v) => v.id !== visitId)
        const visitedPoints = visits.map((v) => v.pointId)
        const collected = {
          mystic: visits.filter((v) => v.category === 'mystic').length,
          calm: visits.filter((v) => v.category === 'calm').length,
        }

        set({
          echoVisits: visits,
          echoVisitedPoints: visitedPoints,
          echoCollected: collected,
        })

        deleteVisitFromSupabase(visitId)
      },

      // Сбросить все посещения эхосферы
      resetEchoVisits: () => {
        set({
          echoVisitedPoints: [],
          echoVisits: [],
          echoActiveVisit: null,
          echoCollected: { mystic: 0, calm: 0 },
        })
        clearAllVisitsFromSupabase()
      },

      // Загрузить посещения из Supabase при инициализации
      loadEchoVisitsFromSupabase: async (userId) => {
        if (!supabase || !userId) return
        try {
          const { data, error } = await supabase
            .from('terracore_echo_visits')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(50)

          if (error) throw error

          if (data && data.length > 0) {
            const visits = data.map((row) => ({
              id: row.id,
              pointId: row.point_id,
              category: row.category,
              pointName: row.point_name,
              coordinates: row.coordinates,
              rating: row.rating,
              noteText: row.note_text,
              media: [], // медиа загружаются отдельно
              createdAt: row.created_at,
            }))

            const visitedPoints = visits.map((v) => v.pointId)
            const collected = {
              mystic: visits.filter((v) => v.category === 'mystic').length,
              calm: visits.filter((v) => v.category === 'calm').length,
            }

            set({
              echoVisits: visits,
              echoVisitedPoints: visitedPoints,
              echoCollected: collected,
            })
          }
        } catch (e) {
          console.warn('[echo] load visits:', e?.message)
        }
      },
    }),
    { name: 'leycore-terracore-v1' }
  )
)

// === SUPABASE ФУНКЦИИ ===

async function saveVisitToSupabase(visit) {
  if (!supabase) return
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    await supabase.from('terracore_echo_visits').insert({
      id: visit.id,
      user_id: user.id,
      point_id: visit.pointId,
      category: visit.category,
      point_name: visit.pointName,
      coordinates: visit.coordinates,
      rating: visit.rating,
      note_text: visit.noteText,
      created_at: visit.createdAt,
    })
  } catch (e) {
    console.warn('[echo] save visit:', e?.message)
  }
}

async function updateVisitInSupabase(visitId, updates) {
  if (!supabase) return
  try {
    const updateData = {}
    if (updates.rating !== undefined) updateData.rating = updates.rating
    if (updates.noteText !== undefined) updateData.note_text = updates.noteText
    if (updates.media !== undefined) {
      // Медиа хранятся в отдельной таблице
      await saveMediaToSupabase(visitId, updates.media)
    }

    if (Object.keys(updateData).length > 0) {
      await supabase
        .from('terracore_echo_visits')
        .update(updateData)
        .eq('id', visitId)
    }
  } catch (e) {
    console.warn('[echo] update visit:', e?.message)
  }
}

async function saveMediaToSupabase(visitId, media) {
  if (!supabase) return
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    // Удаляем старые медиа
    await supabase
      .from('terracore_echo_media')
      .delete()
      .eq('visit_id', visitId)

    // Добавляем новые
    if (media && media.length > 0) {
      const mediaRows = media.map((m) => ({
        visit_id: visitId,
        user_id: user.id,
        type: m.type,
        url: m.url,
      }))
      await supabase.from('terracore_echo_media').insert(mediaRows)
    }
  } catch (e) {
    console.warn('[echo] save media:', e?.message)
  }
}

async function deleteVisitFromSupabase(visitId) {
  if (!supabase) return
  try {
    await supabase.from('terracore_echo_media').delete().eq('visit_id', visitId)
    await supabase.from('terracore_echo_visits').delete().eq('id', visitId)
  } catch (e) {
    console.warn('[echo] delete visit:', e?.message)
  }
}

async function clearAllVisitsFromSupabase() {
  if (!supabase) return
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    await supabase.from('terracore_echo_media').delete().eq('user_id', user.id)
    await supabase.from('terracore_echo_visits').delete().eq('user_id', user.id)
  } catch (e) {
    console.warn('[echo] clear visits:', e?.message)
  }
}

// === УТИЛИТЫ ===

export const districtProgress = (places, d) => {
  const total = d.spots.length
  const clicked = Array.isArray(places[d.id]) ? places[d.id] : []
  return { clicked, total, percent: total ? Math.round((clicked.length / total) * 100) : 0 }
}

export const cityPercent = (places) =>
  Math.round(TC_DISTRICTS.reduce((s, d) => s + districtProgress(places, d).percent, 0) / TC_DISTRICTS.length)

export const ppPercent = (pp) => Math.min(100, pp.length * (100 / TC_QUESTIONS.length))