import { pool } from '../config/db.js'

function parseEventId(value) {
  const eventId = Number(value)
  return Number.isInteger(eventId) && eventId > 0 ? eventId : null
}

export async function checkInTicket(request, response) {
  const qrToken = typeof request.body?.qrToken === 'string' ? request.body.qrToken.trim() : ''
  if (!qrToken) return response.status(400).json({ error: 'Enter or scan a ticket QR code.' })

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const found = await client.query(
      `SELECT t.ticket_id, t.is_used, t.checked_in_at, e.event_id, e.title AS event_title,
              u.name AS attendee_name
       FROM tickets t
       JOIN bookings b ON b.booking_id = t.booking_id
       JOIN events e ON e.event_id = b.event_id
       JOIN users u ON u.user_id = b.attendee_id
       WHERE t.qr_token = $1::uuid AND e.organizer_id = $2
       FOR UPDATE`,
      [qrToken, request.user.userId],
    )
    if (found.rowCount === 0) {
      await client.query('ROLLBACK')
      return response.status(404).json({ error: 'This ticket is not valid for one of your events.' })
    }

    const ticket = found.rows[0]
    if (ticket.is_used) {
      await client.query('ROLLBACK')
      return response.status(409).json({
        error: 'This ticket has already been checked in.',
        ticket: { id: ticket.ticket_id, attendeeName: ticket.attendee_name, eventTitle: ticket.event_title, checkedInAt: ticket.checked_in_at },
      })
    }

    const checkedIn = await client.query(
      `UPDATE tickets SET is_used = TRUE, checked_in_at = NOW()
       WHERE ticket_id = $1 AND is_used = FALSE
       RETURNING checked_in_at`,
      [ticket.ticket_id],
    )
    await client.query('COMMIT')
    return response.status(200).json({
      message: 'Ticket checked in successfully.',
      ticket: {
        id: ticket.ticket_id,
        attendeeName: ticket.attendee_name,
        eventId: ticket.event_id,
        eventTitle: ticket.event_title,
        checkedInAt: checkedIn.rows[0].checked_in_at,
      },
    })
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    if (error.code === '22P02') return response.status(400).json({ error: 'That QR code is not valid.' })
    throw error
  } finally {
    client.release()
  }
}

export async function listEventRegistrations(request, response) {
  const eventId = parseEventId(request.params.eventId)
  if (!eventId) return response.status(400).json({ error: 'Event ID must be a positive whole number.' })

  const eventResult = await pool.query(
    `SELECT event_id, title, venue, city, starts_at
     FROM events WHERE event_id = $1 AND organizer_id = $2`,
    [eventId, request.user.userId],
  )
  if (eventResult.rowCount === 0) return response.status(404).json({ error: 'Event not found.' })

  const registrations = await pool.query(
    `SELECT b.booking_id, b.booking_reference, b.status, b.quantity, b.created_at,
            u.name AS attendee_name, u.email AS attendee_email,
            tt.name AS ticket_type,
            COUNT(t.ticket_id)::int AS ticket_count,
            COUNT(t.ticket_id) FILTER (WHERE t.is_used)::int AS checked_in_count
     FROM bookings b
     JOIN users u ON u.user_id = b.attendee_id
     JOIN ticket_types tt ON tt.ticket_type_id = b.ticket_type_id
     LEFT JOIN tickets t ON t.booking_id = b.booking_id
     WHERE b.event_id = $1
     GROUP BY b.booking_id, u.user_id, tt.ticket_type_id
     ORDER BY b.created_at DESC`,
    [eventId],
  )

  return response.status(200).json({
    event: {
      id: eventResult.rows[0].event_id,
      title: eventResult.rows[0].title,
      venue: eventResult.rows[0].venue,
      city: eventResult.rows[0].city,
      startsAt: eventResult.rows[0].starts_at,
    },
    registrations: registrations.rows.map((registration) => ({
      id: registration.booking_id,
      reference: registration.booking_reference,
      status: registration.status,
      quantity: registration.quantity,
      attendee: { name: registration.attendee_name, email: registration.attendee_email },
      ticketType: registration.ticket_type,
      ticketCount: registration.ticket_count,
      checkedInCount: registration.checked_in_count,
      createdAt: registration.created_at,
    })),
  })
}
