import FriendPicker from "../../components/FriendPicker";

export default function FriendsStep({ draft, updateDraft, friendsState }) {
  const toggleFriend = (friendId) => {
    updateDraft({
      invitedIds: draft.invitedIds.includes(friendId)
        ? draft.invitedIds.filter((id) => id !== friendId)
        : [...draft.invitedIds, friendId],
    });
  };

  return (
    <FriendPicker
      friends={friendsState.friends}
      loading={friendsState.loading}
      error={friendsState.error}
      selectedIds={draft.invitedIds}
      onToggle={toggleFriend}
    />
  );
}
