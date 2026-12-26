// src/redux/slices/relationshipSlice.js
import { createSlice, nanoid } from '@reduxjs/toolkit';

const initialState = {
  partner: null,
  upcomingEvents: [],
  relationshipScore: null,
  checkIns: [],
  giftIdeas: [],
  memories: [],
  hasInitialized: false,
  loading: false,
  error: null,
};

const relationshipSlice = createSlice({
  name: 'relationship',
  initialState,
  reducers: {
    setPartner(state, action) {
      state.partner = action.payload;
      state.hasInitialized = true;
    },
    setUpcomingEvents(state, action) {
      state.upcomingEvents = action.payload;
      state.hasInitialized = true;
    },
    setRelationshipScore(state, action) {
      state.relationshipScore =
        action.payload == null ? null : Math.max(0, Math.min(100, Number(action.payload)));
      state.hasInitialized = true;
    },
    addRelationshipEvent(state, action) {
      state.upcomingEvents.push({ id: `event-${nanoid()}`, ...action.payload });
      state.upcomingEvents.sort((a, b) => String(a.date).localeCompare(String(b.date)));
      state.hasInitialized = true;
    },
    removeRelationshipEvent(state, action) {
      state.upcomingEvents = state.upcomingEvents.filter(
        (item) => item.id !== action.payload && `${item.title}-${item.date}` !== action.payload,
      );
    },
    addCheckIn(state, action) {
      state.checkIns.unshift({
        id: `checkin-${nanoid()}`,
        createdAt: new Date().toISOString(),
        ...action.payload,
      });
      state.relationshipScore = Math.round(
        state.checkIns.slice(0, 7).reduce((sum, item) => sum + item.rating * 20, 0) /
          Math.min(7, state.checkIns.length),
      );
      state.hasInitialized = true;
    },
    addGiftIdea(state, action) {
      state.giftIdeas.unshift({ id: `gift-${nanoid()}`, title: action.payload, completed: false });
      state.hasInitialized = true;
    },
    toggleGiftIdea(state, action) {
      const item = state.giftIdeas.find((gift) => gift.id === action.payload);
      if (item) item.completed = !item.completed;
    },
    removeGiftIdea(state, action) {
      state.giftIdeas = state.giftIdeas.filter((item) => item.id !== action.payload);
    },
    addMemory(state, action) {
      if (!state.memories) state.memories = [];
      state.memories.unshift({
        id: `memory-${nanoid()}`,
        createdAt: new Date().toISOString(),
        photos: [],
        ...action.payload,
      });
      state.hasInitialized = true;
    },
    appendMemoryPhotos(state, action) {
      if (!state.memories) state.memories = [];
      const memory = state.memories.find((item) => item.id === action.payload.id);
      if (memory) memory.photos = [...(memory.photos || []), ...(action.payload.photos || [])];
    },
    removeMemoryPhoto(state, action) {
      const memory = state.memories?.find((item) => item.id === action.payload.memoryId);
      if (memory)
        memory.photos = (memory.photos || []).filter((photo) => photo.id !== action.payload.photoId);
    },
    setMemoryVideo(state, action) {
      const memory = state.memories?.find((item) => item.id === action.payload.id);
      if (memory) memory.video = action.payload.video;
    },
    removeMemory(state, action) {
      state.memories = (state.memories || []).filter((item) => item.id !== action.payload);
    },
    setRelationshipLoading(state, action) {
      state.loading = action.payload;
    },
  },
});

export const {
  setPartner,
  setUpcomingEvents,
  setRelationshipScore,
  addRelationshipEvent,
  removeRelationshipEvent,
  addCheckIn,
  addGiftIdea,
  toggleGiftIdea,
  removeGiftIdea,
  addMemory,
  appendMemoryPhotos,
  removeMemoryPhoto,
  setMemoryVideo,
  removeMemory,
  setRelationshipLoading,
} = relationshipSlice.actions;
export default relationshipSlice.reducer;
