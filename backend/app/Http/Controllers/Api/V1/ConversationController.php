<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Messaging\Actions\SendMessageAction;
use App\Domain\Messaging\Actions\StartConversationAction;
use App\Http\Controllers\Controller;
use App\Models\Conversation;
use App\Models\ConversationParticipant;
use App\Models\Message;
use App\Models\Notification;
use App\Models\Organization;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

/**
 * Messaging endpoints (FR-7, MVP: in-app + notifications; websocket via
 * Reverb deferred per D-003). Channel authorization is enforced here:
 * the caller must be an active member of one of the two organizations and
 * a conversation participant (AD-1).
 */
class ConversationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $organization = $request->attributes->get('organization');

        $conversations = Conversation::query()
            ->where('buyer_organization_id', $organization->id)
            ->orWhere('supplier_organization_id', $organization->id)
            ->with(['buyer:id,name,slug', 'supplier:id,name,slug'])
            ->orderByDesc('last_message_at')
            ->get()
            ->map(fn ($c) => $this->present($c, $organization->id, $request->user()->id));

        return response()->json(['data' => $conversations]);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $conversation = $this->authorizeConversation($request, $id);

        return response()->json(['data' => $this->present($conversation->load(['buyer:id,name,slug', 'supplier:id,name,slug']), $request->attributes->get('organization')->id, $request->user()->id)]);
    }

    public function store(Request $request, StartConversationAction $action): JsonResponse
    {
        $organization = $request->attributes->get('organization');

        $validated = $request->validate([
            'supplier_organization_id' => ['required', 'uuid', 'exists:organizations,id'],
        ]);

        $supplier = Organization::findOrFail($validated['supplier_organization_id']);

        try {
            $conversation = $action->execute($organization, $supplier, $request->user()->id);
        } catch (\DomainException $e) {
            throw ValidationException::withMessages(['conversation' => $e->getMessage()]);
        }

        return response()->json(['data' => $this->present($conversation, $organization->id, $request->user()->id)], 201);
    }

    public function messages(Request $request, string $id): JsonResponse
    {
        $conversation = $this->authorizeConversation($request, $id);

        $messages = $conversation->messages()
            ->with('sender:id,name', 'attachments')
            ->orderBy('created_at')
            ->paginate(50);

        return response()->json(['data' => $messages->items(), 'meta' => [
            'current_page' => $messages->currentPage(),
            'last_page' => $messages->lastPage(),
            'total' => $messages->total(),
        ]]);
    }

    public function send(Request $request, string $id, SendMessageAction $action): JsonResponse
    {
        $conversation = $this->authorizeConversation($request, $id);

        $validated = $request->validate([
            'body' => ['required', 'string', 'max:5000'],
            'attachment' => ['nullable', 'file', 'mimes:pdf,png,jpg,jpeg,webp,doc,docx,xls,xlsx', 'max:5120'], // AD-11
        ]);

        $attachment = null;
        if ($request->hasFile('attachment')) {
            $file = $request->file('attachment');
            $path = $file->store("chat-attachments/{$conversation->id}", 'private'); // AD-11
            $attachment = [
                'path' => $path,
                'original_name' => $file->getClientOriginalName(),
                'mime_type' => $file->getMimeType(),
                'size_bytes' => $file->getSize(),
            ];
        }

        try {
            $message = $action->execute($conversation, $request->user(), $validated['body'], $attachment);
        } catch (\DomainException $e) {
            throw ValidationException::withMessages(['message' => $e->getMessage()]);
        }

        return response()->json(['data' => $message, 'message' => 'Pesan terkirim.'], 201);
    }

    public function markRead(Request $request, string $id): JsonResponse
    {
        $this->authorizeConversation($request, $id);

        ConversationParticipant::where('conversation_id', $id)
            ->where('user_id', $request->user()->id)
            ->update(['last_read_at' => now()]);

        // Clear message notifications for this conversation.
        Notification::where('user_id', $request->user()->id)
            ->where('type', 'message.received')
            ->whereJsonContains('data', ['conversation_id' => $id])
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return response()->json(['message' => 'Ditandai terbaca.']);
    }

    private function authorizeConversation(Request $request, string $id): Conversation
    {
        $organization = $request->attributes->get('organization');

        $conversation = Conversation::where('id', $id)
            ->where(function ($q) use ($organization) {
                $q->where('buyer_organization_id', $organization->id)
                    ->orWhere('supplier_organization_id', $organization->id);
            })
            ->firstOrFail();

        $isParticipant = ConversationParticipant::where('conversation_id', $conversation->id)
            ->where('user_id', $request->user()->id)
            ->exists();

        if (! $isParticipant) {
            abort(403, 'Anda bukan peserta percakapan ini.');
        }

        return $conversation;
    }

    /** @return array<string, mixed> */
    private function present(Conversation $c, string $orgId, string $userId): array
    {
        $isBuyerSide = $c->buyer_organization_id === $orgId;
        $counterpart = $isBuyerSide ? $c->supplier : $c->buyer;

        $lastRead = ConversationParticipant::where('conversation_id', $c->id)
            ->where('user_id', $userId)
            ->value('last_read_at');

        $unread = Message::where('conversation_id', $c->id)
            ->where('sender_id', '!=', $userId)
            ->when($lastRead, fn ($q) => $q->where('created_at', '>', $lastRead))
            ->count();

        return [
            'id' => $c->id,
            'counterpart' => $counterpart ? ['id' => $counterpart->id, 'name' => $counterpart->name, 'slug' => $counterpart->slug] : null,
            'side' => $isBuyerSide ? 'buyer' : 'supplier',
            'last_message_at' => $c->last_message_at?->toIso8601String(),
            'unread_count' => $unread,
        ];
    }
}
