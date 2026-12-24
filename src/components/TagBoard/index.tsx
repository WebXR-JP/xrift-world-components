/**
 * TagBoard コンポーネント
 *
 * ユーザーが選択したタグをローカル/グローバルに扱い、
 * ボードUI（`TagSelector`）と、各ユーザー頭上へのタグ表示（`TagDisplay`）を提供します。
 *
 * 役割:
 * - TagSelector: タグ選択ボードUI の提供
 * - TagDisplay: 各ユーザー頭上へのタグ表示
 * - 両者の同期: インスタンス状態を通じた連携
 */
import { useMemo, useState } from "react";
import { useLanguage } from "../../contexts/LanguageContext";
import { useUsers } from "../../contexts/UsersContext";
import { TagSelector } from "./components/TagSelector";
import { TagDisplay } from "./components/TagDisplay";
import { DEFAULT_COLUMNS, DEFAULT_TAGS, TEXTS } from "./constants";
import { type TagBoardProps } from "./types";
import { splitIntoColumns } from "./utils";

export { type TagBoardProps, type Tag } from "./types";

export const TagBoard = ({
  tags: customTags,
  columns = DEFAULT_COLUMNS,
  title,
  instanceStateKey,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
}: TagBoardProps) => {
  const language = useLanguage();
  const tags = customTags ?? DEFAULT_TAGS[language];
  const { remoteUsers, getMovement, getLocalMovement, localUser, getAvatarHeight, getLocalAvatarHeight } = useUsers();
  const [tagsVisible, setTagsVisible] = useState(true);

  const tagColumns = useMemo(
    () => splitIntoColumns(tags, columns),
    [tags, columns],
  );

  return (
    <>
      {/* タグ選択ボード UI */}
      <TagSelector
        tags={tagColumns}
        title={title ?? TEXTS[language].title}
        instanceStateKey={instanceStateKey}
        position={position}
        rotation={rotation}
        scale={scale}
        tagsVisible={tagsVisible}
        onTagsVisibleChange={setTagsVisible}
      />

      {/* 自分の頭上にタグを表示 */}
      {localUser && (
        <TagDisplay
          userId={localUser.id}
          getMovement={getLocalMovement}
          getAvatarHeight={getLocalAvatarHeight ? () => getLocalAvatarHeight() : undefined}
          tags={tagColumns}
          visible={tagsVisible}
          instanceStateKey={instanceStateKey}
        />
      )}

      {/* 他ユーザーの頭上にタグを表示 */}
      {remoteUsers.map((user) => (
        <TagDisplay
          key={user.id}
          userId={user.id}
          getMovement={getMovement}
          getAvatarHeight={getAvatarHeight}
          tags={tagColumns}
          visible={tagsVisible}
          instanceStateKey={instanceStateKey}
        />
      ))}
    </>
  );
};
