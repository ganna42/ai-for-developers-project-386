import type { MeetingType } from '@booking/api-client';
import {
  Alert,
  Anchor,
  Badge,
  Button,
  Card,
  Container,
  Group,
  Loader,
  NumberInput,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from '@mantine/core';
import { type FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { meetingTypesCreate, meetingTypesList } from '../api';

type LoadState = 'loading' | 'ready' | 'error';

type FormValues = {
  id: string;
  name: string;
  description: string;
  durationMinutes: number | string;
};

type SubmitError = {
  message: string;
  details: string[];
};

const emptyForm: FormValues = {
  id: '',
  name: '',
  description: '',
  durationMinutes: '',
};

export function AdminMeetingTypesPage() {
  const [meetingTypes, setMeetingTypes] = useState<MeetingType[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [formValues, setFormValues] = useState<FormValues>(emptyForm);
  const [submitError, setSubmitError] = useState<SubmitError | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    meetingTypesList()
      .then(({ data, error }) => {
        if (!active) {
          return;
        }

        if (error || !data) {
          setLoadState('error');
          return;
        }

        setMeetingTypes(data);
        setLoadState('ready');
      })
      .catch(() => {
        if (active) {
          setLoadState('error');
        }
      });

    return () => {
      active = false;
    };
  }, []);

  function updateField<Field extends keyof FormValues>(field: Field, value: FormValues[Field]) {
    setFormValues((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    setSubmitting(true);

    try {
      const { data, error } = await meetingTypesCreate({
        body: {
          id: formValues.id,
          name: formValues.name,
          description: formValues.description,
          durationMinutes: Number(formValues.durationMinutes),
        },
      });

      if (error?.code === 'meeting_type_id_taken') {
        setSubmitError({ message: error.message, details: [] });
        return;
      }

      if (error?.code === 'validation_failed') {
        setSubmitError({
          message: error.message,
          details: error.details.map(({ message }) => message),
        });
        return;
      }

      if (error || !data) {
        setSubmitError({ message: 'Не удалось создать тип события', details: [] });
        return;
      }

      setMeetingTypes((current) => [...current, data]);
      setFormValues(emptyForm);
    } catch {
      setSubmitError({ message: 'Не удалось создать тип события', details: [] });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Container size="sm" py="xl">
      <Stack gap="lg">
        <Title order={1}>Типы событий</Title>
        <form onSubmit={handleSubmit}>
          <Stack gap="sm">
            <TextInput
              label="id"
              description="Только строчные латинские буквы, цифры и дефис"
              value={formValues.id}
              onChange={(event) => updateField('id', event.currentTarget.value)}
              required
            />
            <TextInput
              label="Название"
              value={formValues.name}
              onChange={(event) => updateField('name', event.currentTarget.value)}
              required
            />
            <Textarea
              label="Описание"
              value={formValues.description}
              onChange={(event) => updateField('description', event.currentTarget.value)}
              required
            />
            <NumberInput
              label="Длительность, минут"
              min={1}
              max={480}
              allowDecimal={false}
              value={formValues.durationMinutes}
              onChange={(value) => updateField('durationMinutes', value)}
              required
            />
            {submitError && (
              <Alert color="red" title={submitError.message}>
                {submitError.details.length > 0 && (
                  <Stack gap={4}>
                    {submitError.details.map((detail) => (
                      <Text key={detail} size="sm">
                        {detail}
                      </Text>
                    ))}
                  </Stack>
                )}
              </Alert>
            )}
            <Button type="submit" loading={submitting} w="fit-content">
              Создать тип
            </Button>
          </Stack>
        </form>
        <Stack gap="sm">
          <Title order={2} size="h3">
            Созданные типы
          </Title>
          {loadState === 'loading' && <Loader size="sm" aria-label="Загрузка типов событий" />}
          {loadState === 'error' && <Text c="red">Не удалось загрузить типы событий</Text>}
          {loadState === 'ready' &&
            (meetingTypes.length === 0 ? (
              <Text c="dimmed">Пока нет созданных типов</Text>
            ) : (
              <Stack gap="sm">
                {meetingTypes.map((meetingType) => (
                  <Card key={meetingType.id} withBorder padding="lg" radius="md">
                    <Stack gap="xs">
                      <Group justify="space-between" align="center" wrap="nowrap">
                        <Title order={2} size="h4">
                          {meetingType.name}
                        </Title>
                        <Badge variant="light">{`${meetingType.durationMinutes} мин`}</Badge>
                      </Group>
                      <Text c="dimmed">{meetingType.description}</Text>
                      <Text size="xs" c="dimmed">{`id: ${meetingType.id}`}</Text>
                    </Stack>
                  </Card>
                ))}
              </Stack>
            ))}
        </Stack>
        <Anchor component={Link} to="/" w="fit-content">
          На главную
        </Anchor>
      </Stack>
    </Container>
  );
}
