import React, { useEffect, useState } from 'react';
import PrimaryButton from './PrimaryButton';
import BottomSheet from './sheets/BottomSheet';
import TimeWheel from './sheets/TimeWheel';

type Props = {
  visible: boolean;
  title: string;
  value: number;
  onClose: () => void;
  onDone: (mins: number) => void;
};

/** Bottom sheet with the time wheels and a Done button. */
export default function TimeSheet({ visible, title, value, onClose, onDone }: Props) {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    if (visible) {
      setDraft(value);
    }
  }, [visible, value]);

  return (
    <BottomSheet visible={visible} title={title} onClose={onClose}>
      <TimeWheel value={draft} onChange={setDraft} />
      <PrimaryButton title="Done" compact onPress={() => onDone(draft)} />
    </BottomSheet>
  );
}
