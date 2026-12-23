# Data Dictionary

Current source baseline b35dc0e; fields từ7 Mongoose models và validators liên quan. Required/default ở bảng là **schema declaration**, khi controller có yêu cầu mạnh hơn được ghi rõ, không suy required từ API output. Collection names/indexes chỉ declared/inferred, chưa query DB. [Data Model Catalog](../catalogs/DATA_MODEL_CATALOG.md) và [Database Design](DATABASE_DESIGN.md) có indexes/cardinality.

## User

Source: [User.js](../../backend/src/models/User.js); User enums/text limits từ [profile utility](../../backend/src/utils/profile.js).

| Field | Data Type | Required | Default | Constraint | Description | Reference |
| --- | --- | --- | --- | --- | --- | --- |
| _id | ObjectId | Tự sinh | ObjectId() | Unique _id index | Document identity | N/A |
| createdAt | Date | timestamps tự quản lý | Thời điểm create/update | timestamps:true | Timestamp persistence | N/A |
| updatedAt | Date | timestamps tự quản lý | Thời điểm create/update | timestamps:true | Timestamp persistence | N/A |
| __v | Number | Mongoose managed | 0 | Không global optimisticConcurrency flag | Version key; Team touch ++ trong teamMutation | N/A |
| name | String | Có | Không khai báo | trim,max100 | Display name | N/A |
| email | String | Có | Không khai báo | trim/lowercase,max254,unique | Login identity | N/A |
| passwordHash | String | Có | Không khai báo | select:false; DTO omit | bcrypt hash, không raw password | N/A |
| role | String | Có | user | enum user/admin | System role | N/A |
| onboardingCompleted | Boolean | Không | undefined | Missing được coi complete; register tạo false | Legacy compatibility | N/A |
| profileRevision | Number | Không | 0 | min0,safeInteger | CAS revision; DTO dùng tên revision | N/A |
| authVersion | Number | Không | 0 | Middleware integer≥0+compare; DB schema không custom min | Server session revocation version | N/A |
| profile | Embedded object | Không | {} | _id:false | Hồ sơ | Embedded |
| privacy | Embedded object | Không | {} | _id:false | Privacy settings | Embedded |
| emailChangePending | Embedded object | Không | undefined | select:false,_id:false | Pending state, không collection token | Embedded |
| emailChangeRequestedAt | Date | Không | Không khai báo | select:false | Cooldown tracking | N/A |
| profile.headline | String | Không | empty string | trim,max120; onboarding cần headline/bio/organization | Profile text | N/A |
| profile.bio | String | Không | empty string | trim,max2000; onboarding cần headline/bio/organization | Profile text | N/A |
| profile.organization | String | Không | empty string | trim,max120; onboarding cần headline/bio/organization | Profile text | N/A |
| profile.major | String | Không | empty string | trim,max120; onboarding cần headline/bio/organization | Profile text | N/A |
| profile.location | String | Không | empty string | trim,max100; onboarding cần headline/bio/organization | Profile text | N/A |
| profile.avatarColor | String | Không | indigo | enum indigo/blue/emerald/orange/rose/violet/cyan/slate | Profile attribute; preferredRole/experience required khi complete onboarding | N/A |
| profile.preferredRole | String | Không | empty string | enum empty/frontend/backend/fullstack/mobile/ai_ml/data/designer/product/business/other | Profile attribute; preferredRole/experience required khi complete onboarding | N/A |
| profile.experienceLevel | String | Không | empty string | enum empty/beginner/intermediate/advanced | Profile attribute; preferredRole/experience required khi complete onboarding | N/A |
| profile.availability | String | Không | empty string | enum empty/looking_for_team/available/has_team/unavailable | Profile attribute; preferredRole/experience required khi complete onboarding | N/A |
| profile.skills | String[] | Không | [] | ≤20items,string≤40; API trim/NFC/nonempty/dedup | Onboarding cần ít nhất1skill | N/A |
| profile.socialLinks | Embedded object | Không | {} | _id:false | Social links | Embedded |
| profile.socialLinks.github | String | Không | empty string | max2048; API HTTPS/no credentials; named domains hoặc public portfolio hostname | Optional social link | N/A |
| profile.socialLinks.linkedin | String | Không | empty string | max2048; API HTTPS/no credentials; named domains hoặc public portfolio hostname | Optional social link | N/A |
| profile.socialLinks.portfolio | String | Không | empty string | max2048; API HTTPS/no credentials; named domains hoặc public portfolio hostname | Optional social link | N/A |
| profile.socialLinks.facebook | String | Không | empty string | max2048; API HTTPS/no credentials; named domains hoặc public portfolio hostname | Optional social link | N/A |
| privacy.visibility | String | Không | team_members | members/team_members/private | Viewer scope | N/A |
| privacy.showEmail | Boolean | Không | false | API strictBoolean | Optional public fields | N/A |
| privacy.showSocialLinks | Boolean | Không | false | API strictBoolean | Optional public fields | N/A |
| privacy.showActivity | Boolean | Không | false | API strictBoolean | Optional public fields | N/A |
| emailChangePending.newEmail | String | Không | Không khai báo | Parent hidden; tokenHash sparseunique; controller expiry/version/email binding | Pending verification field; không TTL xóa User | N/A |
| emailChangePending.originalEmail | String | Không | Không khai báo | Parent hidden; tokenHash sparseunique; controller expiry/version/email binding | Pending verification field; không TTL xóa User | N/A |
| emailChangePending.tokenHash | String | Không | Không khai báo | Parent hidden; tokenHash sparseunique; controller expiry/version/email binding | Pending verification field; không TTL xóa User | N/A |
| emailChangePending.authVersionAtRequest | Number | Không | Không khai báo | Parent hidden; tokenHash sparseunique; controller expiry/version/email binding | Pending verification field; không TTL xóa User | N/A |
| emailChangePending.requestedAt | Date | Không | Không khai báo | Parent hidden; tokenHash sparseunique; controller expiry/version/email binding | Pending verification field; không TTL xóa User | N/A |
| emailChangePending.expiresAt | Date | Không | Không khai báo | Parent hidden; tokenHash sparseunique; controller expiry/version/email binding | Pending verification field; không TTL xóa User | N/A |
| loginFailedAttempts | Number | Không | 0 | select:false; conditional security updates | Lock/recovery CAS state; raw token không lưu | N/A |
| loginLockedUntil | Date | Không | Không khai báo | select:false; conditional security updates | Lock/recovery CAS state; raw token không lưu | N/A |
| loginLockEventId | String | Không | Không khai báo | select:false; conditional security updates | Lock/recovery CAS state; raw token không lưu | N/A |
| loginRecoveryAcceptedEventId | String | Không | Không khai báo | select:false; conditional security updates | Lock/recovery CAS state; raw token không lưu | N/A |
| loginAlertAttemptedAt | Date | Không | Không khai báo | select:false; conditional security updates | Lock/recovery CAS state; raw token không lưu | N/A |
| loginStateVersion | Number | Không | 0 | select:false; conditional security updates | Lock/recovery CAS state; raw token không lưu | N/A |
| passwordResetTokenHash | String | Không | Không khai báo | select:false; conditional security updates | Lock/recovery CAS state; raw token không lưu | N/A |
| passwordResetExpiresAt | Date | Không | Không khai báo | select:false; conditional security updates | Lock/recovery CAS state; raw token không lưu | N/A |
| passwordResetRequestedAt | Date | Không | Không khai báo | select:false; conditional security updates | Lock/recovery CAS state; raw token không lưu | N/A |

## Hackathon

Source: [Hackathon.js](../../backend/src/models/Hackathon.js); User enums/text limits từ [profile utility](../../backend/src/utils/profile.js).

| Field | Data Type | Required | Default | Constraint | Description | Reference |
| --- | --- | --- | --- | --- | --- | --- |
| _id | ObjectId | Tự sinh | ObjectId() | Unique _id index | Document identity | N/A |
| createdAt | Date | timestamps tự quản lý | Thời điểm create/update | timestamps:true | Timestamp persistence | N/A |
| updatedAt | Date | timestamps tự quản lý | Thời điểm create/update | timestamps:true | Timestamp persistence | N/A |
| title | String | Có | Không khai báo | trim,max200 | Danh mục cuộc thi | N/A |
| organizer | String | Có | Không khai báo | trim,max200 | Danh mục cuộc thi | N/A |
| topic | String | Có | Không khai báo | trim,max100 | Danh mục cuộc thi | N/A |
| location | String | Có | Không khai báo | trim,max200 | Danh mục cuộc thi | N/A |
| description | String | Có | Không khai báo | trim,max10000 | Danh mục cuộc thi | N/A |
| registrationUrl | String | Có | Không khai báo | trim,max2048; protocol http/https | Danh mục cuộc thi | N/A |
| sourceUrl | String | Không | Không khai báo | trim,max2048; protocol http/https | Optional sourceUrl API chấp nhận null | N/A |
| format | String | Có | Không khai báo | online/offline/hybrid | Hình thức | N/A |
| registrationDeadline | Date | Có | Không khai báo | Prevalidate deadline≤start≤end; API ISO-valid calendar | Ngày nghiệp vụ; sync có thể inferred | N/A |
| startDate | Date | Có | Không khai báo | Prevalidate deadline≤start≤end; API ISO-valid calendar | Ngày nghiệp vụ; sync có thể inferred | N/A |
| endDate | Date | Không | null | Prevalidate deadline≤start≤end; API ISO-valid calendar | Ngày nghiệp vụ; sync có thể inferred | N/A |
| archived | Boolean | Có | false | Soft archive | Public visibility | N/A |
| source | String | Không | Không khai báo | trim,max50; compound sparseunique | Internal sync identity, API writes reject | N/A |
| sourceId | String | Không | Không khai báo | trim,max100; compound sparseunique | Internal sync identity, API writes reject | N/A |

## Registration

Source: [Registration.js](../../backend/src/models/Registration.js); User enums/text limits từ [profile utility](../../backend/src/utils/profile.js).

| Field | Data Type | Required | Default | Constraint | Description | Reference |
| --- | --- | --- | --- | --- | --- | --- |
| _id | ObjectId | Tự sinh | ObjectId() | Unique _id index | Document identity | N/A |
| createdAt | Date | timestamps tự quản lý | Thời điểm create/update | timestamps:true | Timestamp persistence | N/A |
| updatedAt | Date | timestamps tự quản lý | Thời điểm create/update | timestamps:true | Timestamp persistence | N/A |
| userId | ObjectId | Có | Không khai báo | Logical ref, controller integrity; không FK | Quan hệ resource | User |
| hackathonId | ObjectId | Có | Không khai báo | Logical ref, controller integrity; không FK | Quan hệ resource | Hackathon |
| status | String | Có | saved | saved/registered; legacy preparing tồn tại trước migration | Tracking tự khai báo | N/A |

## Team

Source: [Team.js](../../backend/src/models/Team.js); User enums/text limits từ [profile utility](../../backend/src/utils/profile.js).

| Field | Data Type | Required | Default | Constraint | Description | Reference |
| --- | --- | --- | --- | --- | --- | --- |
| _id | ObjectId | Tự sinh | ObjectId() | Unique _id index | Document identity | N/A |
| createdAt | Date | timestamps tự quản lý | Thời điểm create/update | timestamps:true | Timestamp persistence | N/A |
| updatedAt | Date | timestamps tự quản lý | Thời điểm create/update | timestamps:true | Timestamp persistence | N/A |
| __v | Number | Mongoose managed | 0 | Không global optimisticConcurrency flag | Version key; Team touch ++ trong teamMutation | N/A |
| hackathonId | ObjectId | Có | Không khai báo | Logical ref, controller integrity; không FK | Quan hệ resource | Hackathon |
| leaderId | ObjectId | Có | Không khai báo | Logical ref, controller integrity; không FK | Quan hệ resource | User |
| name | String | Có | Không khai báo | trim,max100 | Tên đội | N/A |
| memberIds | ObjectId[] | Không | [] implicit Mongoose array | unique(H,memberIds)multikey; creator in members | Danh sách thành viên | User[] refs |
| visibility | String | Không | private | private/public | Join channel | N/A |
| inviteCodeHash | String | Không | null | select:false,partialunique typeString | Hash mã mời | N/A |
| inviteCodeExpiresAt | Date | Không | null | select:false; controller expiry check, no TTL | Mã có hạn10phút | N/A |

## TeamJoinRequest

Source: [TeamJoinRequest.js](../../backend/src/models/TeamJoinRequest.js); User enums/text limits từ [profile utility](../../backend/src/utils/profile.js).

| Field | Data Type | Required | Default | Constraint | Description | Reference |
| --- | --- | --- | --- | --- | --- | --- |
| _id | ObjectId | Tự sinh | ObjectId() | Unique _id index | Document identity | N/A |
| createdAt | Date | timestamps tự quản lý | Thời điểm create/update | timestamps:true | Timestamp persistence | N/A |
| updatedAt | Date | timestamps tự quản lý | Thời điểm create/update | timestamps:true | Timestamp persistence | N/A |
| __v | Number | Mongoose managed | 0 | Không global optimisticConcurrency flag | Version key; Team touch ++ trong teamMutation | N/A |
| teamId | ObjectId | Có | Không khai báo | Logical ref, controller integrity; không FK | Quan hệ resource | Team |
| userId | ObjectId | Có | Không khai báo | Logical ref, controller integrity; không FK | Quan hệ resource | User |
| message | String | Không | empty string | trim,max500 | Lời nhắn | N/A |
| status | String | Không | pending | pending/approved/rejected; partialunique pending | Trạng thái xét duyệt | N/A |
| reviewedAt | Date | Không | null | Set khi approve/reject | Review timestamp | N/A |
| reviewedBy | ObjectId | Không | null | Logical ref | Reviewer | User |

## Task

Source: [Task.js](../../backend/src/models/Task.js); User enums/text limits từ [profile utility](../../backend/src/utils/profile.js).

| Field | Data Type | Required | Default | Constraint | Description | Reference |
| --- | --- | --- | --- | --- | --- | --- |
| _id | ObjectId | Tự sinh | ObjectId() | Unique _id index | Document identity | N/A |
| createdAt | Date | timestamps tự quản lý | Thời điểm create/update | timestamps:true | Timestamp persistence | N/A |
| updatedAt | Date | timestamps tự quản lý | Thời điểm create/update | timestamps:true | Timestamp persistence | N/A |
| __v | Number | Mongoose managed | 0 | Không global optimisticConcurrency flag | Version key; Team touch ++ trong teamMutation | N/A |
| teamId | ObjectId | Có | Không khai báo | Logical ref, controller integrity; không FK | Quan hệ resource | Team |
| assigneeId | ObjectId | Có | Không khai báo | Logical ref, controller integrity; không FK | Quan hệ resource | User |
| title | String | Có | Không khai báo | trim,max200 | Nội dung ngắn | N/A |
| description | String | Không | empty string | max10000; API trim | Mô tả | N/A |
| dueDate | Date | Có | Không khai báo | API calendar/ISO validation | Deadline | N/A |
| status | String | Không | todo | todo/in_progress/in_review/done; transition utility | Workflow state | N/A |
| submittedAt | Date | Không | null | Workflow-specific changes | Review lifecycle | N/A |
| reviewedAt | Date | Không | null | Workflow-specific changes | Review lifecycle | N/A |
| lastReviewDecision | String/null | Không | null | approved/rejected/null | Decision history latest | N/A |
| reviewComment | String | Không | empty string | max2000; review API nonempty trimmed | Latest review comment | N/A |

## AuthRateLimit

Source: [AuthRateLimit.js](../../backend/src/models/AuthRateLimit.js); User enums/text limits từ [profile utility](../../backend/src/utils/profile.js).

| Field | Data Type | Required | Default | Constraint | Description | Reference |
| --- | --- | --- | --- | --- | --- | --- |
| _id | String | Do service cấp | Không khai báo | Unique _id; HMAC(scope,identity,window) | Bucket identity, không User ref | N/A |
| count | Number | Có | Không schema default | Service $inc atomic | Quota attempts | N/A |
| expiresAt | Date | Có | Không khai báo | TTL0 seconds; removal eventual | Fixed-window expiry | N/A |

## Fields chỉ DTO/derived, không persistence

`OwnerProfile.revision` là tên DTO cho profileRevision, không DB field thứhai; `onboardingCompleted` output normalizedmissing→true; `hackathon`, `members`, `leader`, `user`, `team`, `mutualTeams`, `sharedStatistics`, `sharedActivity` là joined/projected DTO context. `savedIds`, overdue, progress/completionRate, Calendar event keys/category/dateKey, page/limit/total/summary/asOf/nextCursor là query/derived values. `token` JWT/reset/invite raw chỉ response/email/client state theo flow, không rawsecret DB field. No Event, Session, SyncHistory hoặc Submission collection.

Đặc biệt model select:false không thay DTO allowlist khi controller select lại hidden fields; API response không đưa security fields trong bảng User ra ngoài. `__v` tồn tại ở User/Team/Task/JoinRequest; toJSON một số model xóa khỏi response, không có nghĩa DB field biến mất. Hackathon/Registration versionKeyfalse.

No relational FK/cascade; ObjectId ref chỉ metadata cho query/populate. `required` không biểu diễn mọi semantic invariant (leader∈members, unique membership, review transition), xem BUSINESS_RULES. Không database introspection/migration/seed/SP3 runtime được thực hiện trong SP2.
