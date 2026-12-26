import Gallery from '../../components/Gallery';
import { validDate, occurrence, dayKey as localDay } from '../../services/calendar';
import CloudPhoto from '../../components/CloudPhoto';
import {uploadPhotos} from '../../services/firebase/photos';
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Image, Alert, Switch } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from 'react-native-vector-icons/Feather';
import { useTheme } from '../../theme/ThemeProvider';
import { AppModal, Button, Card, Input } from '../../components/common';
import { spacing, radius } from '../../theme/spacing';
import {
  addCheckIn,
  addGiftIdea,
  addRelationshipEvent,
  addMemory,
  appendMemoryPhotos,
  removeMemory,
  removeMemoryPhoto,
  removeGiftIdea,
  removeRelationshipEvent,
  setPartner,
  setMemoryVideo,
  toggleGiftIdea,
} from '../../redux/slices/relationshipSlice';
import { buildMemoryVideoStoryboard, chooseMemoryPhotos } from '../../services/memory/mediaService';

const daysUntil = (dateString) => {
  if (!dateString) return null;
  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const difference = Math.round((date.getTime() - today.getTime()) / 86400000);
  return difference < 0 ? null : difference;
};

const RelationshipDashboardScreen = ({ navigation, route }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const dispatch = useDispatch();
  const {
    partner,
    upcomingEvents: events = [],
    relationshipScore,
    checkIns = [],
    giftIdeas = [],
    memories = [],
  } = useSelector((state) => state.relationship);
  const today = useSelector((s) => s.health.day);
  const upcomingEvents = [...events].sort((a, b) =>
    (occurrence(a, today) || '9999').localeCompare(occurrence(b, today) || '9999'),
  );
  const [modal, setModal] = useState(null);
  const [partnerForm, setPartnerForm] = useState({ name: '', birthday: '', anniversary: '' });
  const [annual, setAnnual] = useState(false);
  const [eventForm, setEventForm] = useState({ title: '', date: '' });
  const [checkInForm, setCheckInForm] = useState({ rating: 3, note: '' });
  const [giftIdea, setGiftIdea] = useState('');
  const [memoryForm, setMemoryForm] = useState({ title: '', date: '', caption: '' });
  const [selectedPhotos, setSelectedPhotos] = useState([]);
  const [pickingPhotos, setPickingPhotos] = useState(false);
  const [gallery, setGallery] = useState(null);
  const [videoPreview, setVideoPreview] = useState(null);

  const openPartner = () => {
    setPartnerForm({
      name: partner?.name || '',
      birthday: partner?.birthday || '',
      anniversary: partner?.anniversary || '',
    });
    setModal('partner');
  };
  const savePartner = () => {
    if (!partnerForm.name.trim()) return;
    if ([partnerForm.birthday, partnerForm.anniversary].some((v) => v.trim() && !validDate(v.trim())))
      return Alert.alert('Invalid date', 'Use YYYY-MM-DD.');
    dispatch(
      setPartner({
        name: partnerForm.name.trim(),
        birthday: partnerForm.birthday.trim(),
        anniversary: partnerForm.anniversary.trim(),
      }),
    );
    setModal(null);
  };
  const saveEvent = () => {
    if (!eventForm.title.trim() || !eventForm.date.trim()) return;
    if (!validDate(eventForm.date.trim()) || (!annual && eventForm.date.trim() < localDay()))
      return Alert.alert(
        'Check your date',
        'Use YYYY-MM-DD. For a past birthday, turn on yearly repeat.',
      );
    setAnnual(false);
    dispatch(
      addRelationshipEvent({ annual, title: eventForm.title.trim(), date: eventForm.date.trim() }),
    );
    setEventForm({ title: '', date: '' });
    setModal(null);
  };
  const saveCheckIn = () => {
    dispatch(addCheckIn({ rating: checkInForm.rating, note: checkInForm.note.trim() }));
    setCheckInForm({ rating: 3, note: '' });
    setModal(null);
  };
  const saveGiftIdea = () => {
    if (!giftIdea.trim()) return;
    dispatch(addGiftIdea(giftIdea.trim()));
    setGiftIdea('');
    setModal(null);
  };
  const openMemory = () => {
    setMemoryForm({ title: '', date: '', caption: '' });
    setSelectedPhotos([]);
    setModal('memory');
  };
  const selectPhotos = async (onSelected) => {
    setPickingPhotos(true);
    try {
      const photos = await chooseMemoryPhotos();
      if (photos.length) await onSelected(photos);
    } catch (error) {
      Alert.alert('Could not add photos', error?.message || 'Please try choosing the photos again.');
    } finally {
      setPickingPhotos(false);
    }
  };
  const saveMemory = async () => {
    if (!memoryForm.title.trim() || !memoryForm.date.trim() || !selectedPhotos.length) return;
    if (!validDate(memoryForm.date.trim())) return Alert.alert('Enter a valid date', 'Use YYYY-MM-DD.');
    setPickingPhotos(true);
    try{
    const photos=await uploadPhotos(selectedPhotos);
    dispatch(
      addMemory({
        title: memoryForm.title.trim(),
        date: memoryForm.date.trim(),
        caption: memoryForm.caption.trim(),
        photos,
      }),
    );
    setModal(null);
    }catch{Alert.alert('Photo upload failed','Check your connection and choose photos under 10 MB.')}
    finally{setPickingPhotos(false)}
  };
  const addPhotosToMemory = (memoryId) =>
    selectPhotos(async assets => dispatch(appendMemoryPhotos({ id: memoryId, photos:await uploadPhotos(assets) })));
  const createVideoStoryboard = (memory) => {
    if (!memory.photos?.length) {
      Alert.alert('Add photos first', 'Choose at least one photo before creating a photo storyboard.');
      return;
    }
    const video = buildMemoryVideoStoryboard(memory, partner?.name);
    dispatch(setMemoryVideo({ id: memory.id, video }));
    setVideoPreview({ memory, video });
    setModal('video');
  };

  React.useEffect(() => {
    if (route.params?.quick) {
      navigation.setParams({ quick: false });
      setModal('event');
    }
  }, [route.params?.quick, navigation]);

  const confirmRemoval = (action) =>
    Alert.alert('Remove this record?', 'This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => dispatch(action) },
    ]);
  return (
    <>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Relationship</Text>
            <Text style={styles.subtitle}>
              {partner?.name ? `You & ${partner.name}` : 'Plan the moments that matter.'}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            style={styles.iconButton}
            onPress={openPartner}
            accessibilityLabel="Edit partner profile"
          >
            <Icon name="edit-3" size={19} color={colors.primary} />
          </Pressable>
        </View>

        <Card style={styles.connectionCard}>
          <View style={styles.connectionTop}>
            <View>
              <Text style={styles.eyebrow}>CONNECTION SCORE</Text>
              <Text style={styles.score}>
                {relationshipScore ?? 0}
                <Text style={styles.scoreSuffix}>/100</Text>
              </Text>
            </View>
            <View style={styles.heartIcon}>
              <Icon name="heart" size={22} color={colors.accentRelationship} />
            </View>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${relationshipScore ?? 0}%` }]} />
          </View>
          <View style={styles.connectionFooter}>
            <Pressable
              style={{ flex: 1 }}
              accessibilityRole="button"
              hitSlop={10}
              onPress={() => setModal(checkIns.length ? 'history' : 'checkin')}
            >
              <Text style={styles.scoreHint}>
                {checkIns.length
                  ? `${checkIns.length} check-in${checkIns.length === 1 ? '' : 's'} saved · View history`
                  : 'Rate your day together.'}
              </Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => setModal('checkin')}>
              <Text style={styles.actionLabel}>Check in</Text>
            </Pressable>
          </View>
        </Card>

        <Card style={styles.partnerCard}>
          <View style={styles.partnerAvatar}>
            <Icon name="users" size={20} color={colors.accentRelationship} />
          </View>
          <View style={styles.partnerInfo}>
            <Text style={styles.partnerName}>{partner?.name || 'Add your partner'}</Text>
            <Text style={styles.partnerDetails}>
              {partner?.birthday
                ? `Birthday: ${partner.birthday}`
                : 'Add birthdays, anniversaries, and important dates.'}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Edit partner"
            hitSlop={14}
            onPress={openPartner}
          >
            <Icon name="chevron-right" size={19} color={colors.textMuted} />
          </Pressable>
        </Card>

        <View style={styles.sectionHeader}>
          <View>
            <View style={styles.titleWithIcon}>
              <View style={styles.sectionIcon}>
                <Icon name="image" size={15} color={colors.accentRelationship} />
              </View>
              <Text style={styles.sectionTitle}>Memory studio</Text>
            </View>
            <Text style={styles.sectionCaption}>Keep photos with the day they belong to.</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={openMemory}>
            <Text style={styles.actionLabel}>+ Add</Text>
          </Pressable>
        </View>
        {memories.length ? (
          memories.map((memory) => (
            <Card key={memory.id} style={styles.memoryCard}>
              <View style={styles.memoryHeading}>
                <View style={styles.memoryTitleBlock}>
                  <Text style={styles.memoryTitle}>{memory.title}</Text>
                  <Text style={styles.memoryDate}>{memory.date}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Remove memory"
                  onPress={() => confirmRemoval(removeMemory(memory.id))}
                  hitSlop={14}
                >
                  <Icon name="trash-2" size={17} color={colors.textMuted} />
                </Pressable>
              </View>
              {memory.caption ? <Text style={styles.memoryCaption}>{memory.caption}</Text> : null}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.photoStrip}
              >
                {(memory.photos || []).map((photo) => (
                  <View key={photo.id} style={styles.photoFrame}>
                    <Pressable style={{flex:1}}
                      accessibilityRole="button"
                      accessibilityLabel={'View photo in ' + memory.title}
                      onPress={() => {
                        setGallery({ photos: memory.photos, start: memory.photos.indexOf(photo) });
                        setModal('gallery');
                      }}
                    >
                      <CloudPhoto id={photo.id} style={styles.memoryPhoto} resizeMode="cover" />
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Remove photo"
                      style={styles.removePhoto}
                      onPress={() =>
                        confirmRemoval(removeMemoryPhoto({ memoryId: memory.id, photoId: photo.id }))
                      }
                      hitSlop={14}
                    >
                      <Icon name="x" size={12} color="#FFF" />
                    </Pressable>
                  </View>
                ))}
                <Pressable
                  accessibilityRole="button"
                  style={styles.addPhotoTile}
                  onPress={() => addPhotosToMemory(memory.id)}
                  disabled={pickingPhotos}
                >
                  <Icon name="image" size={18} color={colors.primary} />
                  <Text style={styles.addPhotoText}>{pickingPhotos ? 'Opening…' : 'Photos'}</Text>
                </Pressable>
              </ScrollView>
              <View style={styles.memoryActions}>
                <Pressable
                  accessibilityRole="button"
                  style={styles.videoAction}
                  onPress={() => createVideoStoryboard(memory)}
                >
                  <Icon name="film" size={16} color={colors.primary} />
                  <Text style={styles.videoActionText}>
                    {memory.video ? 'Refresh storyboard' : 'Create storyboard'}
                  </Text>
                </Pressable>
                {memory.video ? (
                  <View style={styles.videoStatus}>
                    <Icon name="star" size={13} color={colors.accentRelationship} />
                    <Text style={styles.videoStatusText}>Storyboard ready</Text>
                  </View>
                ) : null}
              </View>
            </Card>
          ))
        ) : (
          <Card style={styles.emptyMemoryCard}>
            <View style={styles.emptyMemoryIcon}>
              <Icon name="camera" size={20} color={colors.accentRelationship} />
            </View>
            <View style={styles.emptyMemoryBody}>
              <Text style={styles.rowTitle}>Save a day to remember</Text>
              <Text style={styles.memoryCaption}>
                Add photos, a date, and a note. Tap a saved photo to view it or play a slideshow.
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="New memory"
              hitSlop={14}
              onPress={openMemory}
            >
              <Icon name="plus" size={19} color={colors.primary} />
            </Pressable>
          </Card>
        )}

        <View style={styles.sectionHeader}>
          <View style={styles.titleWithIcon}>
            <View style={styles.sectionIcon}>
              <Icon name="calendar" size={15} color={colors.accentRelationship} />
            </View>
            <Text style={styles.sectionTitle}>Important dates</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            accessibilityLabel="Add important date"
            onPress={() => setModal('event')}
          >
            <Text style={styles.actionLabel}>+ Add</Text>
          </Pressable>
        </View>
        <Card padded={false} style={styles.listCard}>
          {upcomingEvents.length ? (
            upcomingEvents.map((event, index) => {
              const next = occurrence(event);
              const count = daysUntil(next);
              const eventKey = event.id || `${event.title}-${event.date}`;
              return (
                <View
                  key={eventKey}
                  style={[styles.eventRow, index < upcomingEvents.length - 1 && styles.rowBorder]}
                >
                  <View style={styles.dateBadge}>
                    <Text style={styles.dateNumber}>{count == null ? '—' : count}</Text>
                    <Text style={styles.dateCaption}>days</Text>
                  </View>
                  <View style={styles.eventBody}>
                    <Text style={styles.rowTitle}>{event.title}</Text>
                    <Text style={styles.rowDetail}>
                      {next || event.date}
                      {event.annual !== false ? ' · Yearly' : next ? '' : ' · Past'}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Remove relationship event"
                    onPress={() => confirmRemoval(removeRelationshipEvent(eventKey))}
                    hitSlop={14}
                  >
                    <Icon name="x" size={18} color={colors.textMuted} />
                  </Pressable>
                </View>
              );
            })
          ) : (
            <Text style={styles.emptyText}>
              Add a birthday, anniversary, or a day you want to remember.
            </Text>
          )}
        </Card>

        <View style={styles.sectionHeader}>
          <View style={styles.titleWithIcon}>
            <View style={styles.sectionIcon}>
              <Icon name="gift" size={15} color={colors.accentRelationship} />
            </View>
            <Text style={styles.sectionTitle}>Gift & date ideas</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            accessibilityLabel="Add gift idea"
            onPress={() => setModal('gift')}
          >
            <Text style={styles.actionLabel}>+ Add</Text>
          </Pressable>
        </View>
        <Card padded={false} style={styles.listCard}>
          {giftIdeas.length ? (
            giftIdeas.map((idea, index) => (
              <View
                key={idea.id}
                style={[styles.ideaRow, index < giftIdeas.length - 1 && styles.rowBorder]}
              >
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: idea.completed }}
                  style={styles.ideaMain}
                  onPress={() => dispatch(toggleGiftIdea(idea.id))}
                >
                  <View style={[styles.check, idea.completed && styles.checkDone]}>
                    {idea.completed ? <Icon name="check" size={13} color="#FFF" /> : null}
                  </View>
                  <Text style={[styles.rowTitle, idea.completed && styles.strike]}>{idea.title}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Remove gift idea"
                  onPress={() => confirmRemoval(removeGiftIdea(idea.id))}
                  hitSlop={14}
                >
                  <Icon name="trash-2" size={16} color={colors.textMuted} />
                </Pressable>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>Keep thoughtful gift ideas and date plans in one place.</Text>
          )}
        </Card>
      </ScrollView>

      <AppModal visible={modal === 'gallery'} onClose={() => setModal(null)} title="Photo memory">
        {modal === 'gallery' && gallery && <Gallery {...gallery} />}
      </AppModal>
      <AppModal visible={modal === 'history'} onClose={() => setModal(null)} title="Check-in history">
        <Text style={styles.modalHint}>Your score averages the last seven ratings, scaled to 100.</Text>
        {checkIns.map((item) => (
          <View style={{ paddingVertical: 12 }} key={item.id}>
            <Text style={styles.rowTitle}>
              {new Date(item.createdAt).toLocaleDateString()} · {item.rating}/5
            </Text>
            <Text style={styles.rowDetail}>{item.note}</Text>
          </View>
        ))}
      </AppModal>
      <AppModal visible={modal === 'partner'} onClose={() => setModal(null)} title="Partner profile">
        <Input
          label="Name"
          value={partnerForm.name}
          onChangeText={(value) => setPartnerForm({ ...partnerForm, name: value })}
          placeholder="Alex"
          autoCapitalize="words"
        />
        <Input
          label="Birthday"
          value={partnerForm.birthday}
          onChangeText={(value) => setPartnerForm({ ...partnerForm, birthday: value })}
          placeholder="YYYY-MM-DD"
        />
        <Input
          label="Anniversary"
          value={partnerForm.anniversary}
          onChangeText={(value) => setPartnerForm({ ...partnerForm, anniversary: value })}
          placeholder="YYYY-MM-DD"
        />
        <Button title="Save profile" onPress={savePartner} disabled={!partnerForm.name.trim()} />
      </AppModal>

      <AppModal visible={modal === 'event'} onClose={() => setModal(null)} title="Add important date">
        <Input
          label="Event"
          value={eventForm.title}
          onChangeText={(value) => setEventForm({ ...eventForm, title: value })}
          placeholder="e.g. Anniversary"
          autoCapitalize="sentences"
        />
        <Input
          label="Date"
          value={eventForm.date}
          onChangeText={(value) => setEventForm({ ...eventForm, date: value })}
          placeholder="YYYY-MM-DD"
        />
        <View style={styles.sectionHeader}>
          <Text style={styles.rowTitle}>Repeat yearly</Text>
          <Switch accessibilityLabel="Repeat yearly" value={annual} onValueChange={setAnnual} />
        </View>
        <Button
          title="Save date"
          onPress={saveEvent}
          disabled={!eventForm.title.trim() || !eventForm.date.trim()}
        />
      </AppModal>

      <AppModal visible={modal === 'checkin'} onClose={() => setModal(null)} title="Connection check-in">
        <Text style={styles.modalHint}>How connected did you feel today?</Text>
        <View style={styles.ratingRow}>
          {[1, 2, 3, 4, 5].map((rating) => (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: checkInForm.rating === rating }}
              key={rating}
              onPress={() => setCheckInForm({ ...checkInForm, rating })}
              style={[styles.rating, checkInForm.rating === rating && styles.ratingActive]}
            >
              <Text
                style={[styles.ratingText, checkInForm.rating === rating && styles.ratingTextActive]}
              >
                {rating}
              </Text>
            </Pressable>
          ))}
        </View>
        <Input
          label="A small note (optional)"
          value={checkInForm.note}
          onChangeText={(value) => setCheckInForm({ ...checkInForm, note: value })}
          placeholder="We cooked dinner together"
          autoCapitalize="sentences"
        />
        <Button title="Save check-in" onPress={saveCheckIn} />
      </AppModal>

      <AppModal visible={modal === 'gift'} onClose={() => setModal(null)} title="Add an idea">
        <Input
          label="Gift or date idea"
          value={giftIdea}
          onChangeText={setGiftIdea}
          placeholder="e.g. Book a pottery class"
          autoCapitalize="sentences"
        />
        <Button title="Save idea" onPress={saveGiftIdea} disabled={!giftIdea.trim()} />
      </AppModal>

      <AppModal visible={modal === 'memory'} onClose={() => setModal(null)} title="New photo memory">
        <Input
          label="Memory title"
          value={memoryForm.title}
          onChangeText={(value) => setMemoryForm({ ...memoryForm, title: value })}
          placeholder="e.g. Beach day"
          autoCapitalize="sentences"
        />
        <Input
          label="Date"
          value={memoryForm.date}
          onChangeText={(value) => setMemoryForm({ ...memoryForm, date: value })}
          placeholder="YYYY-MM-DD"
        />
        <Input
          label="A short note (optional)"
          value={memoryForm.caption}
          onChangeText={(value) => setMemoryForm({ ...memoryForm, caption: value })}
          placeholder="Sunset walk and dinner by the sea"
          autoCapitalize="sentences"
        />
        <Pressable
          accessibilityRole="button"
          style={styles.pickPhotosButton}
          onPress={() =>
            selectPhotos((photos) => setSelectedPhotos((current) => [...current, ...photos]))
          }
          disabled={pickingPhotos}
        >
          <Icon name="image" size={18} color={colors.primary} />
          <Text style={styles.pickPhotosText}>
            {pickingPhotos
              ? 'Opening photo library…'
              : selectedPhotos.length
                ? `Add more photos (${selectedPhotos.length})`
                : 'Choose photos'}
          </Text>
        </Pressable>
        {selectedPhotos.length ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.selectedPhotoStrip}
          >
            {selectedPhotos.map((photo) => (
              <View key={photo.id} style={styles.photoFrame}>
                <Image source={{ uri: photo.uri }} style={styles.memoryPhoto} resizeMode="cover" />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Remove photo"
                  style={styles.removePhoto}
                  onPress={() =>
                    setSelectedPhotos((current) => current.filter((item) => item.id !== photo.id))
                  }
                >
                  <Icon name="x" size={12} color="#FFF" />
                </Pressable>
              </View>
            ))}
          </ScrollView>
        ) : null}
        <Button
          loading={pickingPhotos} title="Save memory"
          onPress={saveMemory}
          disabled={!memoryForm.title.trim() || !memoryForm.date.trim() || !selectedPhotos.length}
        />
      </AppModal>

      <AppModal visible={modal === 'video'} onClose={() => setModal(null)} title="Photo storyboard">
        <View style={styles.videoModalIcon}>
          <Icon name="film" size={22} color={colors.accentRelationship} />
        </View>
        <Text style={styles.modalTitle}>{videoPreview?.memory?.title || 'Memory reel'}</Text>
        <Text style={styles.videoMeta}>
          {videoPreview?.video?.style} · {videoPreview?.video?.durationSeconds || 0} seconds
        </Text>
        <Text style={styles.modalCopy}>
          This scene plan is saved with your synced memory. Use the gallery to play your photos as a slideshow.
        </Text>
        <Text style={styles.promptLabel}>VIDEO PROMPT</Text>
        <Text style={styles.videoPrompt}>{videoPreview?.video?.prompt}</Text>
        <Button title="Done" onPress={() => setModal(null)} />
      </AppModal>
    </>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { padding: spacing.xl, paddingTop: spacing['3xl'], paddingBottom: spacing['3xl'] },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: spacing.xl,
    },
    title: { fontSize: 28, fontWeight: '800', color: colors.textPrimary },
    subtitle: { fontSize: 14, color: colors.textSecondary, marginTop: spacing.xs },
    iconButton: {
      width: 42,
      height: 42,
      borderRadius: radius.full,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    connectionCard: { marginBottom: spacing.md },
    connectionTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    eyebrow: { color: colors.accentRelationship, fontWeight: '800', fontSize: 12, letterSpacing: 0.6 },
    score: { color: colors.textPrimary, fontWeight: '800', fontSize: 34, marginTop: spacing.xs },
    scoreSuffix: { color: colors.textMuted, fontSize: 16 },
    heartIcon: {
      width: 44,
      height: 44,
      borderRadius: radius.full,
      backgroundColor: `${colors.accentRelationship}18`,
      alignItems: 'center',
      justifyContent: 'center',
    },
    progressTrack: {
      height: 8,
      backgroundColor: colors.border,
      borderRadius: radius.full,
      overflow: 'hidden',
      marginTop: spacing.md,
    },
    progressFill: {
      height: '100%',
      backgroundColor: colors.accentRelationship,
      borderRadius: radius.full,
    },
    connectionFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: spacing.sm,
    },
    scoreHint: { color: colors.textMuted, fontSize: 12, flex: 1, marginRight: spacing.sm },
    actionLabel: { color: colors.primary, fontWeight: '700', fontSize: 13 },
    partnerCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    partnerAvatar: {
      width: 42,
      height: 42,
      borderRadius: radius.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: `${colors.accentRelationship}18`,
    },
    partnerInfo: { flex: 1 },
    partnerName: { color: colors.textPrimary, fontSize: 15, fontWeight: '700' },
    partnerDetails: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: spacing.xl,
      marginBottom: spacing.sm,
    },
    titleWithIcon: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    sectionIcon: {
      width: 26,
      height: 26,
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: `${colors.accentRelationship}18`,
    },
    sectionTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '700' },
    sectionCaption: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
    listCard: { overflow: 'hidden' },
    memoryCard: { marginBottom: spacing.md },
    memoryHeading: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
    memoryTitleBlock: { flex: 1, marginRight: spacing.md },
    memoryTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '700' },
    memoryDate: { color: colors.accentRelationship, fontSize: 12, fontWeight: '700', marginTop: 2 },
    memoryCaption: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, marginTop: spacing.sm },
    photoStrip: { gap: spacing.sm, paddingTop: spacing.md },
    selectedPhotoStrip: { gap: spacing.sm, marginBottom: spacing.lg },
    photoFrame: {
      width: 76,
      height: 76,
      borderRadius: radius.md,
      overflow: 'hidden',
      backgroundColor: colors.background,
    },
    memoryPhoto: { width: '100%', height: '100%' },
    removePhoto: {
      position: 'absolute',
      top: 4,
      right: 4,
      width: 20,
      height: 20,
      borderRadius: radius.full,
      backgroundColor: 'rgba(0,0,0,0.62)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    addPhotoTile: {
      width: 76,
      height: 76,
      borderRadius: radius.md,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: colors.primary,
      backgroundColor: `${colors.primary}0D`,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 3,
    },
    addPhotoText: { color: colors.primary, fontSize: 11, fontWeight: '700' },
    memoryActions: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: spacing.md,
    },
    videoAction: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    videoActionText: { color: colors.primary, fontSize: 13, fontWeight: '700' },
    videoStatus: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: `${colors.accentRelationship}16`,
      paddingHorizontal: spacing.sm,
      paddingVertical: 5,
      borderRadius: radius.full,
    },
    videoStatusText: { color: colors.accentRelationship, fontSize: 11, fontWeight: '700' },
    emptyMemoryCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    emptyMemoryIcon: {
      width: 38,
      height: 38,
      borderRadius: radius.md,
      backgroundColor: `${colors.accentRelationship}18`,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyMemoryBody: { flex: 1 },
    eventRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
    dateBadge: {
      width: 42,
      height: 42,
      backgroundColor: `${colors.primary}18`,
      borderRadius: radius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dateNumber: { color: colors.primary, fontSize: 15, lineHeight: 16, fontWeight: '800' },
    dateCaption: { color: colors.primary, fontSize: 9, fontWeight: '700', textTransform: 'uppercase' },
    eventBody: { flex: 1 },
    rowTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: '600' },
    rowDetail: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
    rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
    emptyText: { padding: spacing.md, color: colors.textMuted, fontSize: 13, lineHeight: 19 },
    ideaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: spacing.md,
    },
    ideaMain: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1 },
    check: {
      width: 22,
      height: 22,
      borderRadius: 7,
      borderWidth: 1.5,
      borderColor: colors.border,
      justifyContent: 'center',
      alignItems: 'center',
    },
    checkDone: { backgroundColor: colors.success, borderColor: colors.success },
    strike: { textDecorationLine: 'line-through', color: colors.textMuted },
    modalHint: { color: colors.textSecondary, fontSize: 13, marginBottom: spacing.md },
    ratingRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.xl },
    rating: {
      width: 42,
      height: 42,
      borderRadius: radius.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
    },
    ratingActive: { backgroundColor: colors.accentRelationship, borderColor: colors.accentRelationship },
    ratingText: { color: colors.textSecondary, fontWeight: '700' },
    ratingTextActive: { color: '#FFF' },
    pickPhotosButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.md,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: colors.primary,
      borderRadius: radius.md,
      marginBottom: spacing.md,
      backgroundColor: `${colors.primary}0D`,
    },
    pickPhotosText: { color: colors.primary, fontSize: 14, fontWeight: '700' },
    videoModalIcon: {
      width: 46,
      height: 46,
      borderRadius: radius.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: `${colors.accentRelationship}18`,
      marginBottom: spacing.md,
    },
    modalTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: '800', marginBottom: 3 },
    videoMeta: {
      color: colors.accentRelationship,
      fontSize: 12,
      fontWeight: '700',
      marginBottom: spacing.md,
    },
    modalCopy: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, marginBottom: spacing.lg },
    promptLabel: {
      color: colors.textMuted,
      fontSize: 10,
      letterSpacing: 0.7,
      fontWeight: '800',
      marginBottom: spacing.xs,
    },
    videoPrompt: {
      color: colors.textSecondary,
      fontSize: 12,
      lineHeight: 18,
      backgroundColor: colors.background,
      borderRadius: radius.sm,
      padding: spacing.md,
      marginBottom: spacing.lg,
    },
  });

export default RelationshipDashboardScreen;
