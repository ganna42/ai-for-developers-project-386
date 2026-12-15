import "@typespec/http";

using TypeSpec.Http;

@service(#{ title: "Booking Service" })
namespace BookingService;

model HealthResponse {
  status: "ok";
}

model MeetingType {
  @pattern("^[a-z0-9-]{1,64}$")
  id: string;

  @minLength(1)
  name: string;

  @minLength(1)
  description: string;

  @minValue(1)
  @maxValue(480)
  durationMinutes: int32;
}

model CreateMeetingTypeRequest {
  @pattern("^[a-z0-9-]{1,64}$")
  id: string;

  @minLength(1)
  name: string;

  @minLength(1)
  description: string;

  @minValue(1)
  @maxValue(480)
  durationMinutes: int32;
}

model SlotDay {
  date: plainDate;
  starts: utcDateTime[];
}

model SlotsResponse {
  days: SlotDay[];
}

model Booking {
  id: string;
  typeId: string;
  start: utcDateTime;
  end: utcDateTime;
}

model CreateBookingRequest {
  typeId: string;
  start: utcDateTime;
}

model ValidationDetail {
  path: string;
  message: string;
}

@error
model NotFoundError {
  @statusCode _: 404;
  code: "meeting_type_not_found";
  message: string;
}

@error
model ConflictError {
  @statusCode _: 409;
  code: "meeting_type_id_taken" | "slot_taken";
  message: string;
}

@error
model ValidationError {
  @statusCode _: 422;
  code: "validation_failed";
  message: string;
  details: ValidationDetail[];
}

model Created<T> {
  @statusCode _: 201;
  @body body: T;
}

@route("/health")
@get
op getHealth(): HealthResponse;

@route("/meeting-types")
interface MeetingTypes {
  @get
  list(): MeetingType[];

  @post
  create(@body body: CreateMeetingTypeRequest): Created<MeetingType> | ConflictError | ValidationError;

  @route("/{id}")
  @get
  read(@path id: string): MeetingType | NotFoundError;

  @route("/{id}/slots")
  @get
  slots(@path id: string): SlotsResponse | NotFoundError;
}

@route("/bookings")
interface Bookings {
  @post
  create(@body body: CreateBookingRequest): Created<Booking> | NotFoundError | ConflictError | ValidationError;

  @route("/upcoming")
  @get
  upcoming(): Booking[];
}
